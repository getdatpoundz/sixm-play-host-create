-- One definition of "valid account" and "qualified referral", used by every count and by the draw.
create view sixm_private.beta_accounts as
  select u.id as user_id from auth.users u
  where u.email_confirmed_at is not null and u.deleted_at is null and u.is_anonymous is not true
    and (u.banned_until is null or u.banned_until <= now());

-- Last verified membership counts until a check, a disconnect or an invalid account says otherwise. No expiry.
create view sixm_private.beta_credits as
  select i.inviter_id, i.invited_id, d.checked_at, d.recheck_attempt_at
  from public.invites i
  join sixm_private.beta_accounts a on a.user_id = i.invited_id
  join public.discord_links d on d.user_id = i.invited_id and d.member
  join public.discord_config c on c.singleton and c.guild_id = d.guild_id
  where i.inviter_id <> i.invited_id;

create table public.beta_draws (
  id uuid primary key,
  admin_id uuid not null,
  admin_email text not null,
  winners integer not null check (winners between 1 and 100),
  entrants integer not null check (entrants >= winners),
  tickets bigint not null check (tickets >= entrants),
  created_at timestamptz not null default now()
);
create table public.beta_draw_entries (
  draw_id uuid not null references public.beta_draws(id),
  user_id uuid not null,
  tickets integer not null check (tickets >= 1),
  primary key (draw_id, user_id)
);
-- user_id is the primary key: an account can be selected once, ever.
create table public.beta_draw_winners (
  user_id uuid primary key,
  draw_id uuid not null references public.beta_draws(id),
  position integer not null check (position >= 1),
  tickets integer not null check (tickets >= 1),
  ticket_number bigint not null check (ticket_number >= 1),
  tickets_in_round bigint not null check (tickets_in_round >= ticket_number),
  created_at timestamptz not null default now(),
  unique (draw_id, position),
  foreign key (draw_id, user_id) references public.beta_draw_entries(draw_id, user_id)
);
create index beta_draws_created_at_idx on public.beta_draws (created_at desc);
revoke all on public.beta_draws, public.beta_draw_entries, public.beta_draw_winners from public, anon, authenticated, service_role;
grant select on public.beta_draws, public.beta_draw_entries, public.beta_draw_winners to service_role;
alter table public.beta_draws enable row level security;
alter table public.beta_draw_entries enable row level security;
alter table public.beta_draw_winners enable row level security;

-- Everyone who can be selected now, with 1 + qualified referrals tickets.
create view sixm_private.beta_pool as
  select a.user_id, (1 + coalesce(c.qualified, 0))::integer as tickets
  from sixm_private.beta_accounts a
  left join (select inviter_id, count(*) as qualified from sixm_private.beta_credits group by inviter_id) c on c.inviter_id = a.user_id
  where not exists (select 1 from public.tester_access t where t.user_id = a.user_id and t.status <> 'pending')
    and not exists (select 1 from public.user_roles r where r.user_id = a.user_id and r.role = 'admin'::public.app_role)
    and not exists (select 1 from public.beta_draw_winners w where w.user_id = a.user_id);

-- Referrals behind current entrants that nobody has checked or tried to check in the last 24 hours.
create view sixm_private.beta_checks_due as
  select c.invited_id from sixm_private.beta_credits c join sixm_private.beta_pool p on p.user_id = c.inviter_id
  where greatest(coalesce(c.checked_at, '-infinity'), coalesce(c.recheck_attempt_at, '-infinity')) <= now() - interval '24 hours';
revoke all on sixm_private.beta_accounts, sixm_private.beta_credits, sixm_private.beta_pool, sixm_private.beta_checks_due from public, anon, authenticated, service_role;

create function sixm_private.beta_referrals(p_user uuid)
returns integer language sql stable security definer set search_path = '' as $$
  select count(*)::integer from sixm_private.beta_credits c where c.inviter_id = p_user
$$;

create function sixm_private.beta_is_admin(p_user uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.user_roles r join sixm_private.beta_accounts a on a.user_id = r.user_id
    where r.user_id = p_user and r.role = 'admin'::public.app_role)
$$;

-- The caller's personal invite code, made on first use.
create function sixm_private.invite_code(p_user uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_code text; v_raw bytea; v_try integer := 0;
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  select c.code into v_code from public.invite_codes c where c.user_id = p_user;
  while v_code is null and v_try < 6 loop
    v_try := v_try + 1;
    v_raw := pg_catalog.uuid_send(pg_catalog.gen_random_uuid());
    v_code := '';
    for i in 0..7 loop
      v_code := v_code || substr(v_alphabet, 1 + (get_byte(v_raw, i) % 32), 1);
    end loop;
    begin
      insert into public.invite_codes (user_id, code) values (p_user, v_code);
    exception when unique_violation then
      select c.code into v_code from public.invite_codes c where c.user_id = p_user;
    end;
  end loop;
  return v_code;
end $$;

-- The signed-in account's own link and tickets. Reads only; opening the page changes nobody's chances.
create function public.beta_tickets()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid()); v_code text; v_qualified integer; v_discord integer; v_email integer;
begin
  if v_uid is null or not exists (select 1 from sixm_private.beta_accounts a where a.user_id = v_uid) then return null; end if;
  v_code := sixm_private.invite_code(v_uid);
  if v_code is null then return null; end if;
  v_qualified := sixm_private.beta_referrals(v_uid);
  select count(*) - v_qualified into v_discord from public.invites i
    join sixm_private.beta_accounts a on a.user_id = i.invited_id where i.inviter_id = v_uid;
  select count(*) into v_email from public.invites i join auth.users u on u.id = i.invited_id
    where i.inviter_id = v_uid and u.email_confirmed_at is null and u.deleted_at is null
      and (u.banned_until is null or u.banned_until <= now());
  return jsonb_build_object('code', v_code, 'base', 1, 'qualified', v_qualified, 'tickets', 1 + v_qualified,
    'awaiting_discord', greatest(v_discord, 0), 'awaiting_email', v_email,
    'entered', exists (select 1 from sixm_private.beta_pool p where p.user_id = v_uid),
    'selected', exists (select 1 from public.beta_draw_winners w where w.user_id = v_uid));
end $$;

-- Uniform whole number from 1 to p_max from the server's secure random source, without modulo bias.
create function sixm_private.beta_random(p_max bigint)
returns bigint language plpgsql volatile set search_path = '' as $$
declare v_raw bytea; v_n bigint; v_span constant bigint := 281474976710656;
begin
  if p_max is null or p_max < 1 or p_max > v_span then raise exception 'invalid range'; end if;
  loop
    v_raw := pg_catalog.uuid_send(pg_catalog.gen_random_uuid());
    v_n := 0;
    for i in 0..5 loop v_n := v_n * 256 + get_byte(v_raw, i); end loop;
    exit when v_n < (v_span / p_max) * p_max;
  end loop;
  return 1 + v_n % p_max;
end $$;

-- Draws one ticket among the recorded entrants of p_draw that are not selected yet.
create function sixm_private.beta_pick(p_draw uuid, out picked uuid, out picked_tickets integer, out ticket_number bigint, out round_tickets bigint)
language plpgsql volatile security definer set search_path = '' as $$
begin
  select sum(e.tickets) into round_tickets from public.beta_draw_entries e
    where e.draw_id = p_draw and not exists (select 1 from public.beta_draw_winners w where w.user_id = e.user_id);
  if round_tickets is null then return; end if;
  ticket_number := sixm_private.beta_random(round_tickets);
  select s.user_id, s.tickets into picked, picked_tickets from (
    select e.user_id, e.tickets, sum(e.tickets) over (order by e.user_id) as upto from public.beta_draw_entries e
    where e.draw_id = p_draw and not exists (select 1 from public.beta_draw_winners w where w.user_id = e.user_id)
  ) s where s.upto >= ticket_number order by s.upto limit 1;
end $$;

create function sixm_private.beta_draw_result(p_draw uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', d.id, 'admin', d.admin_email, 'created_at', d.created_at, 'entrants', d.entrants, 'tickets', d.tickets,
    'winners', (select coalesce(jsonb_agg(jsonb_build_object('user_id', w.user_id, 'email', u.email, 'tickets', w.tickets,
        'ticket_number', w.ticket_number, 'round_tickets', w.tickets_in_round, 'status', t.status) order by w.position), '[]'::jsonb)
      from public.beta_draw_winners w left join auth.users u on u.id = w.user_id left join public.tester_access t on t.user_id = w.user_id
      where w.draw_id = d.id))
  from public.beta_draws d where d.id = p_draw
$$;

-- The draw. _request makes a repeated click or retry return the same draw instead of a second one.
-- Selection only: winners wait as pending until an admin approves or denies them.
create function public.beta_draw_run(_admin uuid, _winners integer, _request uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_entrants integer; v_tickets bigint; v_pick record; v_owner uuid;
begin
  if not sixm_private.beta_is_admin(_admin) then return jsonb_build_object('ok', false, 'error', 'forbidden'); end if;
  if _request is null or _winners is null or _winners < 1 or _winners > 100 then return jsonb_build_object('ok', false, 'error', 'invalid'); end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('sixm_beta_draw'));
  -- Approvals and denials wait, so no decision can change between the snapshot and the selection.
  lock table public.tester_access in share row exclusive mode;
  select d.admin_id into v_owner from public.beta_draws d where d.id = _request;
  if found then
    if v_owner <> _admin then return jsonb_build_object('ok', false, 'error', 'invalid'); end if;
    return jsonb_build_object('ok', true, 'draw', sixm_private.beta_draw_result(_request));
  end if;
  if exists (select 1 from sixm_private.beta_checks_due) then return jsonb_build_object('ok', false, 'error', 'checks_due'); end if;
  -- One statement: the totals and the stored entrant list come from the same snapshot.
  with pool as materialized (select p.user_id, p.tickets from sixm_private.beta_pool p),
  totals as (select count(*)::integer as n, coalesce(sum(tickets), 0)::bigint as t from pool),
  draw as (
    insert into public.beta_draws (id, admin_id, admin_email, winners, entrants, tickets)
    select _request, _admin, coalesce(u.email, ''), _winners, totals.n, totals.t from totals join auth.users u on u.id = _admin
    where totals.n >= _winners returning id
  ),
  entries as (
    insert into public.beta_draw_entries (draw_id, user_id, tickets) select draw.id, pool.user_id, pool.tickets from pool cross join draw returning 1
  )
  select n, t into v_entrants, v_tickets from totals;
  if v_entrants < _winners then return jsonb_build_object('ok', false, 'error', 'too_many'); end if;
  for i in 1.._winners loop
    select * into v_pick from sixm_private.beta_pick(_request);
    insert into public.beta_draw_winners (user_id, draw_id, position, tickets, ticket_number, tickets_in_round)
    values (v_pick.picked, _request, i, v_pick.picked_tickets, v_pick.ticket_number, v_pick.round_tickets);
    insert into public.tester_access (user_id, status, requested_at) values (v_pick.picked, 'pending', now()) on conflict (user_id) do nothing;
  end loop;
  return jsonb_build_object('ok', true, 'draw', sixm_private.beta_draw_result(_request));
end $$;

create function public.beta_draw_overview(_admin uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not sixm_private.beta_is_admin(_admin) then return null; end if;
  return (select jsonb_build_object('entrants', count(*), 'tickets', coalesce(sum(p.tickets), 0),
      'checks_due', (select count(*) from sixm_private.beta_checks_due),
      'draws', (select coalesce(jsonb_agg(sixm_private.beta_draw_result(d.id) order by d.created_at desc, d.id), '[]'::jsonb)
        from (select id, created_at from public.beta_draws order by created_at desc, id limit 10) d))
    from sixm_private.beta_pool p);
end $$;

-- Hands the server a small batch of referrals to check with Discord before a draw.
create function public.beta_draw_recheck_claim(_admin uuid, _limit integer)
returns table (user_id uuid, guild_id text, tokens_cipher text) language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if not sixm_private.beta_is_admin(_admin) then return; end if;
  return query
  with picked as (
    select d.user_id from public.discord_links d where d.user_id in (select invited_id from sixm_private.beta_checks_due)
    order by d.user_id limit least(greatest(coalesce(_limit, 1), 1), 20) for update of d skip locked
  )
  update public.discord_links d set recheck_attempt_at = clock_timestamp() from picked p where d.user_id = p.user_id
  returning d.user_id, d.guild_id, d.tokens_cipher;
end $$;

-- Final admin decision on a pending account. No referral count is involved.
create function public.beta_approve(_user uuid, _admin uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not sixm_private.beta_is_admin(_admin) or not exists (select 1 from sixm_private.beta_accounts a where a.user_id = _user) then return false; end if;
  update public.tester_access set status = 'approved', decided_by = _admin, decided_at = clock_timestamp(), updated_at = clock_timestamp()
  where user_id = _user and status = 'pending';
  return found;
end $$;

-- Opening the beta page refreshes a few of the caller's older referrals. Never required for them to count.
create or replace function public.discord_invite_recheck_claim(_user uuid)
returns table (user_id uuid, guild_id text, tokens_cipher text) language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if not exists (select 1 from sixm_private.beta_credits c where c.inviter_id = _user
    and (c.checked_at is null or c.checked_at <= now() - interval '24 hours')) then return; end if;
  insert into sixm_private.invite_recheck as r (user_id, last_at) values (_user, clock_timestamp())
  on conflict (user_id) do update set last_at = excluded.last_at where r.last_at < clock_timestamp() - interval '5 minutes';
  if not found then return; end if;
  return query
  with picked as (
    select d.user_id from public.discord_links d
    where d.user_id in (select c.invited_id from sixm_private.beta_credits c where c.inviter_id = _user
        and (c.checked_at is null or c.checked_at <= now() - interval '24 hours'))
      and (d.recheck_attempt_at is null or d.recheck_attempt_at < clock_timestamp() - interval '30 minutes')
    order by d.recheck_attempt_at nulls first, d.checked_at nulls first, d.user_id limit 6 for update of d skip locked
  )
  update public.discord_links d set recheck_attempt_at = clock_timestamp() from picked p where d.user_id = p.user_id
  returning d.user_id, d.guild_id, d.tokens_cipher;
end $$;

create or replace function public.admin_qualified_invites(_ids uuid[])
returns table (account_id uuid, qualified integer) language sql stable security definer set search_path = '' as $$
  select x, sixm_private.beta_referrals(x) from unnest(_ids) x
$$;

-- The five-person queue is gone: saving or checking a Discord connection no longer queues anyone.
create or replace function public.discord_link_check(_user uuid, _previous text, _cipher text, _member boolean)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  update public.discord_links d set tokens_cipher = _cipher, member = _member, checked_at = clock_timestamp(), updated_at = clock_timestamp()
  where d.user_id = _user and d.tokens_cipher = _previous and exists (select 1 from public.discord_config c where c.guild_id = d.guild_id);
  return found;
end $$;

create or replace function public.discord_link_save(_user uuid, _discord text, _guild text, _cipher text, _member boolean)
returns text language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from auth.users where id = _user for key share;
  if not found or not exists (select 1 from public.discord_config where guild_id = _guild) then return 'invalid'; end if;
  insert into public.discord_links (user_id, discord_id, guild_id, tokens_cipher, member, checked_at)
  values (_user, _discord, _guild, _cipher, _member, clock_timestamp())
  on conflict (user_id) do update set discord_id = excluded.discord_id, guild_id = excluded.guild_id, tokens_cipher = excluded.tokens_cipher,
    member = excluded.member, checked_at = excluded.checked_at, updated_at = clock_timestamp();
  return 'saved';
exception when unique_violation then return 'already_linked';
end $$;

-- Read-only answers for the version of the site that is still published; remove once the new one is live.
create or replace function public.invite_progress()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb := public.beta_tickets();
begin
  if r is null then return null; end if;
  return jsonb_build_object('code', r -> 'code', 'confirmed', (r ->> 'qualified')::integer + (r ->> 'awaiting_discord')::integer, 'required', 5);
end $$;
create or replace function public.discord_invite_progress()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb := public.beta_tickets();
begin
  if r is null then return null; end if;
  return public.invite_progress() || jsonb_build_object('qualified', r -> 'qualified', 'recheck', 0);
end $$;
comment on function public.invite_progress() is 'DEPRECATED: replaced by beta_tickets(). Display only for the previously published site; queues nobody.';
comment on function public.discord_invite_progress() is 'DEPRECATED: replaced by beta_tickets(). Display only for the previously published site; queues nobody.';

drop trigger sixm_invite_confirmed on auth.users;
drop function public.invite_confirmed();
drop function public.discord_beta_approve(uuid, uuid, timestamptz);
drop function public.discord_beta_candidates(uuid, uuid);
drop function sixm_private.invite_enqueue(uuid);
drop function sixm_private.invite_qualified(uuid, timestamptz);
drop function sixm_private.invite_recheckable(uuid);
drop function sixm_private.invite_confirmed(uuid);
drop function sixm_private.invite_required();

revoke all on function sixm_private.beta_referrals(uuid), sixm_private.beta_is_admin(uuid), sixm_private.invite_code(uuid), sixm_private.beta_random(bigint),
  sixm_private.beta_pick(uuid), sixm_private.beta_draw_result(uuid) from public, anon, authenticated, service_role;
revoke all on function public.beta_tickets() from public, anon, service_role;
grant execute on function public.beta_tickets() to authenticated;
revoke all on function public.beta_draw_run(uuid, integer, uuid), public.beta_draw_overview(uuid), public.beta_draw_recheck_claim(uuid, integer), public.beta_approve(uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.beta_draw_run(uuid, integer, uuid), public.beta_draw_overview(uuid), public.beta_draw_recheck_claim(uuid, integer), public.beta_approve(uuid, uuid)
  to service_role;