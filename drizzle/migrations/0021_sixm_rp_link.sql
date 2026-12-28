-- Private matchmaker for the SIXM desktop client: one admin host, one accepted friend as guest.
-- Unlogged: these rows are transient signalling only, so they stay out of the write-ahead log.
create unlogged table sixm_private.rp_link_host (
  singleton boolean not null default true,
  room uuid not null,
  host_id uuid not null,
  expires_at timestamptz not null,
  constraint rp_link_host_pkey primary key (singleton),
  constraint rp_link_host_singleton check (singleton),
  constraint rp_link_host_room_key unique (room)
);

create unlogged table sixm_private.rp_link_guest (
  singleton boolean not null default true,
  room uuid not null,
  host_room uuid not null,
  guest_id uuid not null,
  offer text,
  answer text,
  answered_at timestamptz,
  expires_at timestamptz not null,
  constraint rp_link_guest_pkey primary key (singleton),
  constraint rp_link_guest_singleton check (singleton),
  constraint rp_link_guest_room_key unique (room),
  constraint rp_link_guest_host_room_fkey foreign key (host_room) references sixm_private.rp_link_host (room) on delete cascade,
  -- pending: offer only. connected: the offer is gone, the answer is kept for a short retry window.
  constraint rp_link_guest_state check ((answered_at is null and offer is not null and answer is null) or (answered_at is not null and offer is null))
);
create index rp_link_guest_host_room_idx on sixm_private.rp_link_guest (host_room);

create unlogged table sixm_private.rp_link_rate (
  user_id uuid not null,
  action text not null,
  window_start timestamptz not null,
  hits integer not null,
  constraint rp_link_rate_pkey primary key (user_id, action),
  constraint rp_link_rate_action check (action in ('call', 'start'))
);
create index rp_link_rate_window_idx on sixm_private.rp_link_rate (window_start);

alter table sixm_private.rp_link_host enable row level security;
alter table sixm_private.rp_link_guest enable row level security;
alter table sixm_private.rp_link_rate enable row level security;
revoke all on table sixm_private.rp_link_host from public, anon, authenticated, service_role;
revoke all on table sixm_private.rp_link_guest from public, anon, authenticated, service_role;
revoke all on table sixm_private.rp_link_rate from public, anon, authenticated, service_role;

comment on table sixm_private.rp_link_host is 'The single live host lease of public.sixm_rp_link; 45 seconds, refreshed by poll.';
comment on table sixm_private.rp_link_guest is 'The single guest seat of public.sixm_rp_link; offers and answers live at most 60 seconds.';
comment on table sixm_private.rp_link_rate is 'Per-account call counters for public.sixm_rp_link.';

-- One counter row per account and kind; the window restarts in place.
create function sixm_private.rp_link_hit(p_user uuid, p_action text, p_limit integer)
returns boolean
language sql
volatile
set search_path = ''
as $$
  with bumped as (
    insert into sixm_private.rp_link_rate as r (user_id, action, window_start, hits)
    values (p_user, p_action, pg_catalog.date_trunc('minute', pg_catalog.clock_timestamp()), 1)
    on conflict (user_id, action) do update set
      hits = case when r.window_start >= excluded.window_start then r.hits + 1 else 1 end,
      window_start = greatest(r.window_start, excluded.window_start)
    returning r.hits
  )
  select b.hits <= p_limit from bumped b;
$$;

-- The only account that may host. Null, so everything is refused, unless there is exactly one admin and it is active.
create function sixm_private.rp_link_admin()
returns uuid
language sql
stable
set search_path = ''
as $$
  select a.ids[1]
  from (
    select pg_catalog.array_agg(distinct r.user_id) as ids
    from public.user_roles r
    where r.role = 'admin'::public.app_role
  ) a
  where pg_catalog.cardinality(a.ids) = 1 and sixm_private.account_active(a.ids[1]);
$$;

create function sixm_private.rp_link_friend(p_admin uuid, p_user uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select p_admin is not null and p_user is not null and p_admin <> p_user
    and exists (
      select 1 from sixm_private.friendships f
      where f.user_low = least(p_admin, p_user) and f.user_high = greatest(p_admin, p_user) and f.status = 'accepted'
    )
    and sixm_private.account_active(p_user);
$$;

-- Drops everything expired and everyone who lost the right to be connected. Deleting a host drops its guest.
create function sixm_private.rp_link_sweep(p_admin uuid, p_now timestamptz)
returns void
language plpgsql
volatile
set search_path = ''
as $$
begin
  delete from sixm_private.rp_link_host h where h.expires_at <= p_now or h.host_id is distinct from p_admin;
  delete from sixm_private.rp_link_guest g where g.expires_at <= p_now or not sixm_private.rp_link_friend(p_admin, g.guest_id);
  update sixm_private.rp_link_guest g set answer = null where g.answer is not null and g.answered_at <= p_now - interval '60 seconds';
  delete from sixm_private.rp_link_rate r where (r.user_id, r.action) in (
    select x.user_id, x.action from sixm_private.rp_link_rate x
    where x.window_start < p_now - interval '10 minutes'
    order by x.window_start limit 50 for update skip locked
  );
end;
$$;

create function sixm_private.rp_link_core(p_uid uuid, p_action text, p_room text, p_payload text)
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
  v_admin uuid;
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
  v_admin := sixm_private.rp_link_admin();
  perform sixm_private.rp_link_sweep(v_admin, v_now);

  v_is_host := coalesce(v_admin = p_uid, false);
  if not v_is_host and not sixm_private.rp_link_friend(v_admin, p_uid) then
    return c_denied;
  end if;

  if p_action is null or p_room is null or p_payload is null
    or p_action not in ('status', 'open', 'poll', 'knock', 'answer', 'wait', 'keep', 'close') then
    return c_invalid;
  end if;
  if (p_action in ('open', 'poll', 'answer') and not v_is_host) or (p_action in ('knock', 'wait', 'keep') and v_is_host) then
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

  select * into h from sixm_private.rp_link_host x where x.singleton;
  select * into g from sixm_private.rp_link_guest x where x.singleton;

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

revoke all on function sixm_private.rp_link_hit(uuid, text, integer) from public, anon, authenticated, service_role;
revoke all on function sixm_private.rp_link_admin() from public, anon, authenticated, service_role;
revoke all on function sixm_private.rp_link_friend(uuid, uuid) from public, anon, authenticated, service_role;
revoke all on function sixm_private.rp_link_sweep(uuid, timestamptz) from public, anon, authenticated, service_role;
revoke all on function sixm_private.rp_link_core(uuid, text, text, text) from public, anon, authenticated, service_role;

create function public.sixm_rp_link(p_action text, p_room text, p_payload text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  c_denied constant jsonb := pg_catalog.jsonb_build_object('state', 'denied');
  v_uid uuid := auth.uid();
begin
  if v_uid is null or not sixm_private.account_active(v_uid) then
    return c_denied;
  end if;
  return sixm_private.rp_link_core(v_uid, p_action, p_room, p_payload);
exception when others then
  -- Never surface or log an error that could carry a payload.
  return c_denied;
end;
$$;

revoke all on function public.sixm_rp_link(text, text, text) from public, anon, service_role;
grant execute on function public.sixm_rp_link(text, text, text) to authenticated;