create table sixm_private.reconnect_sessions (
  session_id text collate "C" primary key,
  host_id uuid not null,
  guest_id uuid not null,
  round integer not null default 0,
  offer text collate "C",
  offer_at timestamptz,
  answer text collate "C",
  answer_at timestamptz,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  constraint reconnect_sessions_id_format check (session_id ~ '^[0-9a-f]{64}$'),
  constraint reconnect_sessions_members_differ check (host_id <> guest_id),
  constraint reconnect_sessions_round check (round between 0 and 10000),
  constraint reconnect_sessions_offer_format check (offer is null or (char_length(offer) between 7 and 16384 and offer ~ '^SIXM1-[A-Za-z0-9_-]+$')),
  constraint reconnect_sessions_answer_format check (answer is null or (char_length(answer) between 7 and 16384 and answer ~ '^SIXM1-[A-Za-z0-9_-]+$')),
  constraint reconnect_sessions_offer_stamp check ((offer is null) = (offer_at is null)),
  constraint reconnect_sessions_answer_stamp check ((answer is null) = (answer_at is null)),
  constraint reconnect_sessions_payload_needs_round check ((offer is null and answer is null) or round >= 1),
  constraint reconnect_sessions_lifetime check (expires_at > created_at and expires_at <= created_at + interval '3 hours')
);
create index reconnect_sessions_expires_at_idx on sixm_private.reconnect_sessions (expires_at);
create index reconnect_sessions_offer_at_idx on sixm_private.reconnect_sessions (offer_at) where offer_at is not null;
create index reconnect_sessions_answer_at_idx on sixm_private.reconnect_sessions (answer_at) where answer_at is not null;

create table sixm_private.session_rate (
  user_id uuid not null,
  action text not null,
  window_start timestamptz not null,
  hits integer not null default 1,
  primary key (user_id, action, window_start),
  constraint session_rate_action check (action in ('request', 'offer', 'turn', 'turn_global')),
  constraint session_rate_hits check (hits > 0)
);
create index session_rate_window_start_idx on sixm_private.session_rate (window_start);

alter table sixm_private.reconnect_sessions enable row level security;
alter table sixm_private.session_rate enable row level security;
revoke all on table sixm_private.reconnect_sessions from public, anon, authenticated, service_role;
revoke all on table sixm_private.session_rate from public, anon, authenticated, service_role;

comment on table sixm_private.reconnect_sessions is 'Reconnect mailbox for paired launchers. Reached only through public.sixm_reconnect.';
comment on table sixm_private.session_rate is 'Per-minute counters for public.sixm_reconnect and public.sixm_turn_gate.';

create function sixm_private.account_active(p_uid uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1 from auth.users u
    where u.id = p_uid
      and u.deleted_at is null
      and (u.email_confirmed_at is not null or u.phone_confirmed_at is not null)
      and (u.banned_until is null or u.banned_until <= pg_catalog.now())
      and u.is_anonymous is not true
  );
$$;

create function sixm_private.session_hit(p_user uuid, p_action text, p_limit integer)
returns boolean
language sql
volatile
set search_path = ''
as $$
  with bumped as (
    insert into sixm_private.session_rate as r (user_id, action, window_start, hits)
    values (p_user, p_action, pg_catalog.date_trunc('minute', pg_catalog.now()), 1)
    on conflict (user_id, action, window_start) do update set hits = r.hits + 1
    returning r.hits
  )
  select b.hits <= p_limit from bumped b;
$$;

create function sixm_private.reconnect_purge()
returns void
language sql
volatile
set search_path = ''
as $$
  delete from sixm_private.reconnect_sessions s
  where s.session_id in (
    select x.session_id from sixm_private.reconnect_sessions x
    where x.expires_at <= pg_catalog.now()
    for update skip locked
  );
  update sixm_private.reconnect_sessions s
  set answer = null, answer_at = null
  where s.session_id in (
    select x.session_id from sixm_private.reconnect_sessions x
    where x.answer_at <= pg_catalog.now() - interval '60 seconds'
    for update skip locked
  );
  update sixm_private.reconnect_sessions s
  set offer = null, offer_at = null
  where s.session_id in (
    select x.session_id from sixm_private.reconnect_sessions x
    where x.offer_at <= pg_catalog.now() - interval '60 seconds'
    for update skip locked
  );
  delete from sixm_private.session_rate r
  where (r.user_id, r.action, r.window_start) in (
    select x.user_id, x.action, x.window_start from sixm_private.session_rate x
    where x.window_start < pg_catalog.now() - interval '2 minutes'
    for update skip locked
  );
$$;

-- Best-effort: a failure here must never break an ordinary invitation.
create function sixm_private.reconnect_capture()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  begin
    insert into sixm_private.reconnect_sessions (session_id, host_id, guest_id, created_at, expires_at)
    values (
      pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(old.offer || ':' || new.answer, 'UTF8')), 'hex'),
      new.host_id, new.guest_id, pg_catalog.now(), pg_catalog.now() + interval '3 hours'
    )
    on conflict (session_id) do nothing;
  exception when others then
    null;
  end;
  return null;
end;
$$;

create trigger pair_invites_reconnect_capture
after update of answer on sixm_private.pair_invites
for each row
when (old.offer is not null and old.answer is null and new.answer is not null and new.guest_id is not null)
execute function sixm_private.reconnect_capture();

create function sixm_private.reconnect_core(p_uid uuid, p_session text, p_action text, p_round integer, p_payload text)
returns jsonb
language plpgsql
volatile
set search_path = ''
as $$
declare
  c_invalid constant jsonb := pg_catalog.jsonb_build_object('state', 'invalid');
  c_limited constant jsonb := pg_catalog.jsonb_build_object('state', 'limited');
  c_sent constant jsonb := pg_catalog.jsonb_build_object('state', 'sent');
  c_hold constant interval := interval '60 seconds';
  v_now timestamptz := pg_catalog.now();
  s sixm_private.reconnect_sessions%rowtype;
begin
  perform sixm_private.reconnect_purge();

  if not sixm_private.session_hit(p_uid, 'request', 75) then
    return c_limited;
  end if;
  if p_session is null or p_action is null or p_round is null or p_payload is null then
    return c_invalid;
  end if;
  if p_action = 'offer' and not sixm_private.session_hit(p_uid, 'offer', 10) then
    return c_limited;
  end if;
  if (p_session collate "C") !~ '^[0-9a-f]{64}$' then
    return c_invalid;
  end if;

  if p_action = 'poll' then
    if p_payload <> '' or p_round < 0 then
      return c_invalid;
    end if;
    select * into s from sixm_private.reconnect_sessions r
    where r.session_id = p_session and r.expires_at > v_now and (r.host_id = p_uid or r.guest_id = p_uid);
    if not found then
      return c_invalid;
    end if;
    if s.guest_id = p_uid then
      if s.round > p_round and s.offer is not null and s.offer_at > v_now - c_hold then
        return pg_catalog.jsonb_build_object('state', 'offer', 'round', s.round, 'payload', s.offer);
      end if;
    elsif s.round = p_round and s.answer is not null and s.answer_at > v_now - c_hold then
      return pg_catalog.jsonb_build_object('state', 'answer', 'round', s.round, 'payload', s.answer);
    end if;
    return pg_catalog.jsonb_build_object('state', 'waiting');

  elsif p_action = 'close' then
    if p_payload <> '' then
      return c_invalid;
    end if;
    delete from sixm_private.reconnect_sessions r
    where r.session_id = p_session and r.expires_at > v_now and (r.host_id = p_uid or r.guest_id = p_uid);
    if not found then
      return c_invalid;
    end if;
    return pg_catalog.jsonb_build_object('state', 'closed');

  elsif p_action in ('offer', 'answer') then
    if p_round < 1 or p_round > 10000
      or pg_catalog.char_length(p_payload) not between 7 and 16384
      or (p_payload collate "C") !~ '^SIXM1-[A-Za-z0-9_-]+$' then
      return c_invalid;
    end if;
    select * into s from sixm_private.reconnect_sessions r
    where r.session_id = p_session and r.expires_at > v_now and (r.host_id = p_uid or r.guest_id = p_uid)
    for update;
    if not found then
      return c_invalid;
    end if;

    if p_action = 'offer' then
      if s.host_id <> p_uid then
        return c_invalid;
      end if;
      if p_round > s.round then
        update sixm_private.reconnect_sessions r
        set round = p_round, offer = p_payload, offer_at = v_now, answer = null, answer_at = null
        where r.session_id = p_session;
        return c_sent;
      end if;
      if p_round = s.round and s.offer is not null and s.offer_at > v_now - c_hold and s.offer = p_payload then
        return c_sent;
      end if;
      return c_invalid;
    end if;

    if s.guest_id <> p_uid or p_round <> s.round or s.offer is null or s.offer_at <= v_now - c_hold then
      return c_invalid;
    end if;
    if s.answer is null then
      update sixm_private.reconnect_sessions r
      set answer = p_payload, answer_at = v_now
      where r.session_id = p_session;
      return c_sent;
    end if;
    if s.answer = p_payload then
      return c_sent;
    end if;
    return c_invalid;
  end if;

  return c_invalid;
end;
$$;

create function sixm_private.turn_gate_core(p_uid uuid)
returns jsonb
language plpgsql
volatile
set search_path = ''
as $$
begin
  if not sixm_private.session_hit(p_uid, 'turn', 6) then
    return pg_catalog.jsonb_build_object('state', 'limited');
  end if;
  if not sixm_private.session_hit('00000000-0000-0000-0000-000000000000'::uuid, 'turn_global', 120) then
    return pg_catalog.jsonb_build_object('state', 'limited');
  end if;
  return pg_catalog.jsonb_build_object('state', 'ok');
end;
$$;

revoke all on function sixm_private.account_active(uuid) from public, anon, authenticated, service_role;
revoke all on function sixm_private.session_hit(uuid, text, integer) from public, anon, authenticated, service_role;
revoke all on function sixm_private.reconnect_purge() from public, anon, authenticated, service_role;
revoke all on function sixm_private.reconnect_capture() from public, anon, authenticated, service_role;
revoke all on function sixm_private.reconnect_core(uuid, text, text, integer, text) from public, anon, authenticated, service_role;
revoke all on function sixm_private.turn_gate_core(uuid) from public, anon, authenticated, service_role;

create function public.sixm_reconnect(p_session text, p_action text, p_round integer, p_payload text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  c_unavailable constant jsonb := pg_catalog.jsonb_build_object('state', 'unavailable');
  v_uid uuid := auth.uid();
begin
  if v_uid is null or not sixm_private.account_active(v_uid) then
    return c_unavailable;
  end if;
  return sixm_private.reconnect_core(v_uid, p_session, p_action, p_round, p_payload);
exception when others then
  return c_unavailable;
end;
$$;

create function public.sixm_turn_gate()
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  c_unavailable constant jsonb := pg_catalog.jsonb_build_object('state', 'unavailable');
  v_uid uuid := auth.uid();
begin
  if v_uid is null or not sixm_private.account_active(v_uid) then
    return c_unavailable;
  end if;
  return sixm_private.turn_gate_core(v_uid);
exception when others then
  return c_unavailable;
end;
$$;

revoke all on function public.sixm_reconnect(text, text, integer, text) from public, anon, service_role;
grant execute on function public.sixm_reconnect(text, text, integer, text) to authenticated;
revoke all on function public.sixm_turn_gate() from public, anon, service_role;
grant execute on function public.sixm_turn_gate() to authenticated;

comment on function public.sixm_reconnect(text, text, integer, text) is 'SIXM launcher reconnect mailbox: offer, answer, poll, close. Signed-in confirmed accounts, session members only.';
comment on function public.sixm_turn_gate() is 'Account and rate check used by the sixm-turn relay credentials endpoint.';