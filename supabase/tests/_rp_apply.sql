-- Two named admins may host the private matchmaker, one at a time. The RPC name, arguments and JSON stay the same.
-- The accounts are resolved once, here; at run time only their fixed ids count.
create table sixm_private.rp_link_eligible (
  user_id uuid not null,
  constraint rp_link_eligible_pkey primary key (user_id),
  constraint rp_link_eligible_user_id_fkey foreign key (user_id) references auth.users (id) on delete cascade
);
alter table sixm_private.rp_link_eligible enable row level security;
revoke all on table sixm_private.rp_link_eligible from public, anon, authenticated, service_role;
comment on table sixm_private.rp_link_eligible is 'Accounts that may host public.sixm_rp_link while they are active admins. Fixed by migration only.';

do $m$
declare
  v_name text;
  v_ids uuid[];
begin
  foreach v_name in array array['GetDat', 'One'] loop
    select pg_catalog.array_agg(distinct p.user_id) into v_ids
    from public.profiles p
    join public.user_roles r on r.user_id = p.user_id and r.role = 'admin'::public.app_role
    where p.display_name = v_name and sixm_private.account_active(p.user_id);
    if pg_catalog.cardinality(v_ids) is distinct from 1 then
      raise exception 'rp_link: expected exactly one active admin profile per requested name';
    end if;
    insert into sixm_private.rp_link_eligible (user_id) values (v_ids[1]);
  end loop;
  if (select count(*) from sixm_private.rp_link_eligible) <> 2 then
    raise exception 'rp_link: expected two different accounts';
  end if;
end;
$m$;

-- Listed, still an admin and still active: read live on every call.
create function sixm_private.rp_link_may_host(p_user uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (select 1 from sixm_private.rp_link_eligible e where e.user_id = p_user)
    and exists (select 1 from public.user_roles r where r.user_id = p_user and r.role = 'admin'::public.app_role)
    and sixm_private.account_active(p_user);
$$;

-- Drops everything expired, a host that lost the right to host, and a guest who is no longer that host's friend.
create function sixm_private.rp_link_sweep(p_now timestamptz)
returns void
language plpgsql
volatile
set search_path = ''
as $$
begin
  delete from sixm_private.rp_link_host h where h.expires_at <= p_now or not sixm_private.rp_link_may_host(h.host_id);
  delete from sixm_private.rp_link_guest g
  where g.expires_at <= p_now or not exists (
    select 1 from sixm_private.rp_link_host h
    where h.room = g.host_room and sixm_private.rp_link_friend(h.host_id, g.guest_id)
  );
  update sixm_private.rp_link_guest g set answer = null where g.answer is not null and g.answered_at <= p_now - interval '60 seconds';
  delete from sixm_private.rp_link_rate r where (r.user_id, r.action) in (
    select x.user_id, x.action from sixm_private.rp_link_rate x
    where x.window_start < p_now - interval '10 minutes'
    order by x.window_start limit 50 for update skip locked
  );
end;
$$;

create or replace function sixm_private.rp_link_core(p_uid uuid, p_action text, p_room text, p_payload text)
returns jsonb
language plpgsql
volatile
set search_path = ''
as $$
declare
  c_denied constant jsonb := pg_catalog.jsonb_build_object('state', 'denied');
  c_invalid constant jsonb := pg_catalog.jsonb_build_object('state', 'invalid');
  c_offline constant jsonb := pg_catalog.jsonb_build_object('state', 'offline');
  c_busy constant jsonb := pg_catalog.jsonb_build_object('state', 'busy');
  c_limited constant jsonb := pg_catalog.jsonb_build_object('state', 'limited');
  c_lease constant interval := interval '45 seconds';
  c_pending constant interval := interval '60 seconds';
  v_now timestamptz;
  v_allowed boolean;
  v_is_host boolean;
  v_room uuid;
  h sixm_private.rp_link_host%rowtype;
  g sixm_private.rp_link_guest%rowtype;
begin
  if not sixm_private.rp_link_hit(p_uid, 'call', 180) then
    return c_limited;
  end if;
  if p_action in ('open', 'knock') and not sixm_private.rp_link_hit(p_uid, 'start', 20) then
    return c_limited;
  end if;

  -- One call at a time from here on; rights, time and rows are all read after the lock.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('sixm_rp_link', 0));
  v_now := pg_catalog.clock_timestamp();
  perform sixm_private.rp_link_sweep(v_now);
  select * into h from sixm_private.rp_link_host x where x.singleton;
  select * into g from sixm_private.rp_link_guest x where x.singleton;
  v_allowed := sixm_private.rp_link_may_host(p_uid);

  if h.room is not null then
    -- Live: the lease owner is the host. Everyone else, the other eligible admin included, must be the owner's friend.
    v_is_host := h.host_id = p_uid;
    if not v_is_host and not sixm_private.rp_link_friend(h.host_id, p_uid) then
      return c_denied;
    end if;
  else
    -- Idle: an eligible admin is a host. An eligible admin who was the other's guest still hears that the host is gone.
    v_is_host := v_allowed and coalesce(p_action not in ('knock', 'wait', 'keep'), true);
    if not v_is_host and not exists (
      select 1 from sixm_private.rp_link_eligible e
      where sixm_private.rp_link_may_host(e.user_id) and sixm_private.rp_link_friend(e.user_id, p_uid)
    ) then
      return c_denied;
    end if;
  end if;

  if p_action is null or p_room is null or p_payload is null
    or p_action not in ('status', 'open', 'poll', 'knock', 'answer', 'wait', 'keep', 'close') then
    return c_invalid;
  end if;
  if (p_action in ('open', 'poll', 'answer') and not v_is_host and not v_allowed) or (p_action in ('knock', 'wait', 'keep') and v_is_host) then
    return c_denied;
  end if;
  if p_action in ('status', 'open', 'knock') then
    if p_room <> '' then
      return c_invalid;
    end if;
  else
    if (p_room collate "C") !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      return c_invalid;
    end if;
    v_room := p_room::uuid;
  end if;
  -- Same rule as ^SIXM1-[A-Za-z0-9_-]{1,16378}$; Postgres patterns cannot count past 255, so the length is checked apart.
  if p_action in ('knock', 'answer') then
    if pg_catalog.char_length(p_payload) not between 7 and 16384 or (p_payload collate "C") !~ '^SIXM1-[A-Za-z0-9_-]+$' then
      return c_invalid;
    end if;
  elsif p_payload <> '' then
    return c_invalid;
  end if;

  -- An eligible admin who does not own the live lease: a stale host id, or a guest id that is not theirs to answer.
  if p_action in ('poll', 'answer') and not v_is_host then
    return c_invalid;
  end if;

  if p_action = 'status' then
    return pg_catalog.jsonb_build_object(
      'state', case when v_is_host then 'host' else 'guest' end,
      'online', h.room is not null,
      'busy', g.room is not null
    );

  elsif p_action = 'open' then
    if h.room is not null then
      return c_busy;
    end if;
    v_room := pg_catalog.gen_random_uuid();
    insert into sixm_private.rp_link_host (room, host_id, expires_at) values (v_room, p_uid, v_now + c_lease);
    return pg_catalog.jsonb_build_object('state', 'open', 'room', v_room);

  elsif p_action = 'poll' then
    if h.room is distinct from v_room then
      return c_invalid;
    end if;
    update sixm_private.rp_link_host x set expires_at = v_now + c_lease where x.room = v_room;
    if g.room is null then
      return pg_catalog.jsonb_build_object('state', 'waiting');
    elsif g.answered_at is null then
      return pg_catalog.jsonb_build_object('state', 'offer', 'room', g.room, 'peer', g.guest_id, 'payload', g.offer);
    end if;
    return pg_catalog.jsonb_build_object('state', 'connected', 'room', g.room, 'peer', g.guest_id);

  elsif p_action = 'knock' then
    if h.room is null then
      return c_offline;
    elsif g.room is not null then
      return c_busy;
    end if;
    v_room := pg_catalog.gen_random_uuid();
    insert into sixm_private.rp_link_guest (room, host_room, guest_id, offer, expires_at)
    values (v_room, h.room, p_uid, p_payload, v_now + c_pending);
    return pg_catalog.jsonb_build_object('state', 'pending', 'room', v_room);

  elsif p_action = 'answer' then
    if g.room is distinct from v_room or g.answered_at is not null then
      return c_invalid;
    end if;
    update sixm_private.rp_link_guest x
    set offer = null, answer = p_payload, answered_at = v_now, expires_at = v_now + c_lease
    where x.room = v_room;
    return pg_catalog.jsonb_build_object('state', 'sent');

  elsif p_action = 'close' then
    if v_is_host and h.room = v_room then
      delete from sixm_private.rp_link_host x where x.room = v_room;
    elsif g.room = v_room and (v_is_host or g.guest_id = p_uid) then
      delete from sixm_private.rp_link_guest x where x.room = v_room;
    else
      return c_invalid;
    end if;
    return pg_catalog.jsonb_build_object('state', 'closed');
  end if;

  -- wait and keep: only the exact guest of the exact live seat
  if h.room is null then
    return c_offline;
  elsif g.room is distinct from v_room or g.guest_id is distinct from p_uid then
    return c_invalid;
  end if;
  if p_action = 'wait' then
    if g.answered_at is null then
      return pg_catalog.jsonb_build_object('state', 'waiting');
    elsif g.answer is not null then
      return pg_catalog.jsonb_build_object('state', 'answer', 'payload', g.answer);
    end if;
    return c_invalid;
  end if;
  if g.answered_at is null then
    return c_invalid;
  end if;
  update sixm_private.rp_link_guest x set expires_at = v_now + c_lease where x.room = v_room;
  return pg_catalog.jsonb_build_object('state', 'connected');
end;
$$;

drop function sixm_private.rp_link_sweep(uuid, timestamptz);
drop function sixm_private.rp_link_admin();

revoke all on function sixm_private.rp_link_may_host(uuid) from public, anon, authenticated, service_role;
revoke all on function sixm_private.rp_link_sweep(timestamptz) from public, anon, authenticated, service_role;
revoke all on function sixm_private.rp_link_core(uuid, text, text, text) from public, anon, authenticated, service_role;
