create extension if not exists pg_cron;

create schema if not exists sixm_private;
revoke all on schema sixm_private from public, anon, authenticated, service_role;

create table sixm_private.pair_invites (
  code text collate "C" primary key,
  host_id uuid not null unique,
  guest_id uuid,
  offer text collate "C",
  answer text collate "C",
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  constraint pair_invites_code_format check (code ~ '^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$'),
  constraint pair_invites_offer_format check (offer is null or (char_length(offer) between 7 and 16384 and offer ~ '^SIXM1-[A-Za-z0-9_-]+$')),
  constraint pair_invites_answer_format check (answer is null or (char_length(answer) between 7 and 16384 and answer ~ '^SIXM1-[A-Za-z0-9_-]+$')),
  constraint pair_invites_one_payload check (num_nonnulls(offer, answer) = 1),
  constraint pair_invites_guest_differs check (guest_id is null or guest_id <> host_id),
  constraint pair_invites_answer_needs_guest check (answer is null or guest_id is not null),
  constraint pair_invites_lifetime check (expires_at > created_at and expires_at <= created_at + interval '5 minutes')
);
create index pair_invites_expires_at_idx on sixm_private.pair_invites (expires_at);

create table sixm_private.pair_rate (
  user_id uuid not null,
  action text not null,
  window_start timestamptz not null,
  hits integer not null default 1,
  primary key (user_id, action, window_start),
  constraint pair_rate_action check (action in ('create', 'guest', 'reply', 'poll', 'poll_invalid', 'close', 'other')),
  constraint pair_rate_hits check (hits > 0)
);
create index pair_rate_window_start_idx on sixm_private.pair_rate (window_start);

alter table sixm_private.pair_invites enable row level security;
alter table sixm_private.pair_rate enable row level security;
revoke all on table sixm_private.pair_invites from public, anon, authenticated, service_role;
revoke all on table sixm_private.pair_rate from public, anon, authenticated, service_role;

comment on table sixm_private.pair_invites is 'Short-lived launcher invitations. Reached only through public.sixm_pair.';
comment on table sixm_private.pair_rate is 'Per-account, per-minute attempt counters for public.sixm_pair.';

-- Atomic counter: one upsert per attempt, true while the account is within the limit.
create function sixm_private.pair_hit(p_user uuid, p_action text, p_limit integer)
returns boolean
language sql
volatile
set search_path = ''
as $$
  with bumped as (
    insert into sixm_private.pair_rate as r (user_id, action, window_start, hits)
    values (p_user, p_action, pg_catalog.date_trunc('minute', pg_catalog.now()), 1)
    on conflict (user_id, action, window_start) do update set hits = r.hits + 1
    returning r.hits
  )
  select b.hits <= p_limit from bumped b;
$$;

create function sixm_private.pair_purge()
returns void
language sql
volatile
set search_path = ''
as $$
  delete from sixm_private.pair_invites i
  where i.code in (
    select x.code from sixm_private.pair_invites x
    where x.expires_at <= pg_catalog.now()
    for update skip locked
  );
  delete from sixm_private.pair_rate r
  where (r.user_id, r.action, r.window_start) in (
    select x.user_id, x.action, x.window_start from sixm_private.pair_rate x
    where x.window_start < pg_catalog.now() - interval '2 minutes'
    for update skip locked
  );
$$;

revoke all on function sixm_private.pair_hit(uuid, text, integer) from public, anon, authenticated, service_role;
revoke all on function sixm_private.pair_purge() from public, anon, authenticated, service_role;

create function public.sixm_pair(p_action text, p_code text, p_payload text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  c_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  c_bytes constant integer[] := array[0, 1, 2, 3, 4, 5, 10, 11];
  c_invalid constant jsonb := pg_catalog.jsonb_build_object('state', 'invalid');
  c_limited constant jsonb := pg_catalog.jsonb_build_object('state', 'limited');
  c_unavailable constant jsonb := pg_catalog.jsonb_build_object('state', 'unavailable');
  v_uid uuid := auth.uid();
  v_now timestamptz := pg_catalog.now();
  v_code_ok boolean;
  v_payload_ok boolean;
  v_code text;
  v_text text;
  v_raw bytea;
  v_byte integer;
  v_try integer;
begin
  if v_uid is null then
    return c_unavailable;
  end if;

  if not exists (
    select 1 from auth.users u
    where u.id = v_uid
      and u.deleted_at is null
      and (u.email_confirmed_at is not null or u.phone_confirmed_at is not null)
      and (u.banned_until is null or u.banned_until <= v_now)
      and pg_catalog.coalesce(u.is_anonymous, false) = false
  ) then
    return c_unavailable;
  end if;

  perform sixm_private.pair_purge();

  if p_action is null or p_code is null or p_payload is null then
    if not sixm_private.pair_hit(v_uid, 'other', 20) then
      return c_limited;
    end if;
    return c_invalid;
  end if;

  v_code_ok := (p_code collate "C") ~ '^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$';
  v_payload_ok := pg_catalog.char_length(p_payload) between 7 and 16384
    and (p_payload collate "C") ~ '^SIXM1-[A-Za-z0-9_-]+$';

  if p_action = 'create' then
    if not sixm_private.pair_hit(v_uid, 'create', 5) then
      return c_limited;
    end if;
    if p_code <> '' or not v_payload_ok then
      return c_invalid;
    end if;

    delete from sixm_private.pair_invites i where i.host_id = v_uid;

    for v_try in 1..6 loop
      v_raw := pg_catalog.uuid_send(pg_catalog.gen_random_uuid());
      v_code := '';
      foreach v_byte in array c_bytes loop
        v_code := v_code || pg_catalog.substr(c_alphabet, (pg_catalog.get_byte(v_raw, v_byte) & 31) + 1, 1);
      end loop;
      begin
        insert into sixm_private.pair_invites (code, host_id, offer, created_at, expires_at)
        values (v_code, v_uid, p_payload, v_now, v_now + interval '5 minutes');
        return pg_catalog.jsonb_build_object('state', 'created', 'code', v_code);
      exception when unique_violation then
        delete from sixm_private.pair_invites i where i.host_id = v_uid;
      end;
    end loop;
    return c_unavailable;

  elsif p_action = 'guest' then
    if not sixm_private.pair_hit(v_uid, 'guest', 10) then
      return c_limited;
    end if;
    if p_payload <> '' or not v_code_ok then
      return c_invalid;
    end if;

    update sixm_private.pair_invites i
    set guest_id = v_uid
    where i.code = p_code
      and i.expires_at > v_now
      and i.host_id <> v_uid
      and (i.guest_id is null or i.guest_id = v_uid)
      and i.offer is not null
    returning i.offer into v_text;
    if not found then
      return c_invalid;
    end if;
    return pg_catalog.jsonb_build_object('state', 'offer', 'payload', v_text);

  elsif p_action = 'reply' then
    if not sixm_private.pair_hit(v_uid, 'reply', 10) then
      return c_limited;
    end if;
    if not v_code_ok or not v_payload_ok then
      return c_invalid;
    end if;

    update sixm_private.pair_invites i
    set answer = p_payload, offer = null
    where i.code = p_code
      and i.expires_at > v_now
      and i.guest_id = v_uid
      and i.answer is null;
    if not found then
      return c_invalid;
    end if;
    return pg_catalog.jsonb_build_object('state', 'sent');

  elsif p_action = 'poll' then
    if not sixm_private.pair_hit(v_uid, 'poll', 45) then
      return c_limited;
    end if;

    if v_code_ok and p_payload = '' then
      delete from sixm_private.pair_invites i
      where i.code = p_code
        and i.host_id = v_uid
        and i.expires_at > v_now
        and i.answer is not null
      returning i.answer into v_text;
      if found then
        return pg_catalog.jsonb_build_object('state', 'answer', 'payload', v_text);
      end if;
      if exists (
        select 1 from sixm_private.pair_invites i
        where i.code = p_code and i.host_id = v_uid and i.expires_at > v_now
      ) then
        return pg_catalog.jsonb_build_object('state', 'waiting');
      end if;
    end if;

    if not sixm_private.pair_hit(v_uid, 'poll_invalid', 10) then
      return c_limited;
    end if;
    return c_invalid;

  elsif p_action = 'close' then
    if not sixm_private.pair_hit(v_uid, 'close', 20) then
      return c_limited;
    end if;
    if p_payload <> '' or not v_code_ok then
      return c_invalid;
    end if;
    delete from sixm_private.pair_invites i where i.code = p_code and i.host_id = v_uid;
    return pg_catalog.jsonb_build_object('state', 'closed');
  end if;

  if not sixm_private.pair_hit(v_uid, 'other', 20) then
    return c_limited;
  end if;
  return c_invalid;
exception when others then
  return c_unavailable;
end;
$$;

revoke all on function public.sixm_pair(text, text, text) from public, anon, service_role;
grant execute on function public.sixm_pair(text, text, text) to authenticated;

comment on function public.sixm_pair(text, text, text) is 'One-code SIXM launcher invitations: create, guest, reply, poll, close. Signed-in confirmed accounts only.';