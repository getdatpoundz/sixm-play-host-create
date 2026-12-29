-- Discord bonus switch. One private row; changed only through beta_bonus_set.
create table sixm_private.beta_bonus_settings (
  singleton boolean primary key default true check (singleton),
  enabled boolean not null default true,
  updated_at timestamptz not null default now(),
  updated_by uuid
);
insert into sixm_private.beta_bonus_settings default values;

-- The welcome steps are only for accounts created from this moment on.
create table sixm_private.beta_onboarding_start (
  singleton boolean primary key default true check (singleton),
  starts_at timestamptz not null default now()
);
insert into sixm_private.beta_onboarding_start default values;
create table sixm_private.beta_onboarding (
  user_id uuid primary key,
  step smallint not null default 1 check (step between 1 and 3),
  skipped boolean not null default false,
  completed_at timestamptz,
  updated_at timestamptz not null default now()
);

-- The SIXM Verified role per Discord account: what it should be, and whether Discord confirmed it.
-- Not tied to discord_links, so a removal can still be retried after a disconnect or account deletion.
create table sixm_private.discord_role_sync (
  discord_id text primary key check (discord_id ~ '^[0-9]{17,20}$'),
  user_id uuid not null,
  desired boolean not null,
  settled boolean not null default false,
  attempted boolean not null default false,
  attempts integer not null default 0,
  next_attempt_at timestamptz not null default now(),
  leased_until timestamptz,
  last_error text check (length(last_error) <= 40),
  updated_at timestamptz not null default now()
);
create index discord_role_sync_due on sixm_private.discord_role_sync (next_attempt_at) where not settled;
create index discord_role_sync_user on sixm_private.discord_role_sync (user_id);

alter table sixm_private.beta_bonus_settings enable row level security;
alter table sixm_private.beta_onboarding_start enable row level security;
alter table sixm_private.beta_onboarding enable row level security;
alter table sixm_private.discord_role_sync enable row level security;
revoke all on sixm_private.beta_bonus_settings, sixm_private.beta_onboarding_start, sixm_private.beta_onboarding, sixm_private.discord_role_sync
  from public, anon, authenticated, service_role;

-- The one ticket calculation: 1 for the account, at most 1 for Discord, 1 per qualified referral.
create view sixm_private.beta_ticket_parts as
  select a.user_id, 1 as base,
    case when coalesce(s.enabled, false) and d.user_id is not null then 1 else 0 end as bonus,
    coalesce(c.qualified, 0)::integer as referrals,
    d.checked_at, d.recheck_attempt_at
  from sixm_private.beta_accounts a
  left join sixm_private.beta_bonus_settings s on s.singleton
  left join (public.discord_links d join public.discord_config g on g.singleton and g.guild_id = d.guild_id)
    on d.user_id = a.user_id and d.member
  left join (select inviter_id, count(*) as qualified from sixm_private.beta_credits group by inviter_id) c on c.inviter_id = a.user_id;
revoke all on sixm_private.beta_ticket_parts from public, anon, authenticated, service_role;

create or replace view sixm_private.beta_pool as
  select a.user_id, (a.base + a.bonus + a.referrals)::integer as tickets
  from sixm_private.beta_ticket_parts a
  where not exists (select 1 from public.tester_access t where t.user_id = a.user_id and t.status <> 'pending')
    and not exists (select 1 from public.user_roles r where r.user_id = a.user_id and r.role = 'admin'::public.app_role)
    and not exists (select 1 from public.beta_draw_winners w where w.user_id = a.user_id);

-- Memberships behind current tickets that nobody checked or tried to check in the last 24 hours.
create or replace view sixm_private.beta_checks_due as
  select c.invited_id from sixm_private.beta_credits c join sixm_private.beta_pool p on p.user_id = c.inviter_id
  where greatest(coalesce(c.checked_at, '-infinity'), coalesce(c.recheck_attempt_at, '-infinity')) <= now() - interval '24 hours'
  union
  select b.user_id from sixm_private.beta_ticket_parts b join sixm_private.beta_pool p on p.user_id = b.user_id
  where b.bonus = 1 and greatest(coalesce(b.checked_at, '-infinity'), coalesce(b.recheck_attempt_at, '-infinity')) <= now() - interval '24 hours';

-- Read by the previously published page, which accepts only base + referrals. The bonus is left out on purpose.
create or replace function public.beta_tickets()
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
  return jsonb_build_object('code', v_code, 'base', 1, 'qualified', v_qualified, 'tickets', 1 + v_qualified, 'complete', true,
    'needs_name', not exists (select 1 from public.profiles p where p.user_id = v_uid and p.display_name is not null),
    'needs_discord', not exists (select 1 from public.discord_links d join public.discord_config c on c.singleton and c.guild_id = d.guild_id
      where d.user_id = v_uid and d.member),
    'awaiting_discord', greatest(v_discord, 0), 'awaiting_email', v_email,
    'entered', exists (select 1 from sixm_private.beta_pool p where p.user_id = v_uid),
    'selected', exists (select 1 from public.beta_draw_winners w where w.user_id = v_uid));
end $$;
comment on function public.beta_tickets() is 'DEPRECATED: replaced by beta_account(). Keeps its answer without the Discord bonus for the previously published site.';

-- Null when the account has no welcome steps: created earlier, unconfirmed or already finished.
create function sixm_private.beta_onboarding_state(p_user uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('step', coalesce(o.step, 1), 'skipped', coalesce(o.skipped, false))
  from sixm_private.beta_accounts a
  join auth.users u on u.id = a.user_id
  join sixm_private.beta_onboarding_start s on s.singleton and u.created_at >= s.starts_at
  left join sixm_private.beta_onboarding o on o.user_id = a.user_id
  where a.user_id = p_user and o.completed_at is null
$$;
revoke all on function sixm_private.beta_onboarding_state(uuid) from public, anon, authenticated, service_role;

-- The signed-in account's own status. The ticket numbers are the ones the draw uses.
create function public.beta_account()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); r jsonb; v_parts record;
begin
  r := public.beta_tickets();
  if r is null then return null; end if;
  select * into v_parts from sixm_private.beta_ticket_parts t where t.user_id = v_uid;
  return (r - 'complete' - 'needs_discord') || jsonb_build_object(
    'base', v_parts.base, 'bonus', v_parts.bonus, 'qualified', v_parts.referrals, 'tickets', v_parts.base + v_parts.bonus + v_parts.referrals,
    'bonus_enabled', coalesce((select s.enabled from sixm_private.beta_bonus_settings s), false),
    'linked', exists (select 1 from public.discord_links d where d.user_id = v_uid),
    'member', not (r ->> 'needs_discord')::boolean,
    'onboarding', sixm_private.beta_onboarding_state(v_uid));
end $$;
revoke all on function public.beta_account() from public, anon, service_role;
grant execute on function public.beta_account() to authenticated;

-- Moves only the caller's own welcome steps, and never reopens finished ones.
create function public.beta_onboarding_save(_step integer, _skipped boolean, _done boolean)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid());
begin
  if _step is null or _step not between 1 and 3 or _skipped is null or _done is null
    or v_uid is null or sixm_private.beta_onboarding_state(v_uid) is null then return false; end if;
  insert into sixm_private.beta_onboarding as o (user_id, step, skipped, completed_at)
  values (v_uid, _step, _skipped, case when _done then now() end)
  on conflict (user_id) do update set step = excluded.step, skipped = excluded.skipped, completed_at = excluded.completed_at, updated_at = now()
  where o.completed_at is null;
  return found;
end $$;
revoke all on function public.beta_onboarding_save(integer, boolean, boolean) from public, anon, service_role;
grant execute on function public.beta_onboarding_save(integer, boolean, boolean) to authenticated;

create function public.beta_bonus_set(_admin uuid, _enabled boolean)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if _enabled is null or not sixm_private.beta_is_admin(_admin) then return false; end if;
  -- Waits for a running draw, so nobody's tickets change while one is recorded.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('sixm_beta_draw'));
  update sixm_private.beta_bonus_settings set enabled = _enabled, updated_at = now(), updated_by = _admin where singleton and enabled <> _enabled;
  if found then
    insert into public.admin_actions (admin_id, admin_email, action, target_user_id, target_email)
    select _admin, coalesce(u.email, ''), case when _enabled then 'enable_discord_bonus' else 'disable_discord_bonus' end, _admin, 'Discord bonus ticket'
    from auth.users u where u.id = _admin;
  end if;
  return true;
end $$;
revoke all on function public.beta_bonus_set(uuid, boolean) from public, anon, authenticated;
grant execute on function public.beta_bonus_set(uuid, boolean) to service_role;

create or replace function public.beta_draw_overview(_admin uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not sixm_private.beta_is_admin(_admin) then return null; end if;
  return (select jsonb_build_object('entrants', count(*), 'tickets', coalesce(sum(p.tickets), 0),
      'checks_due', (select count(*) from sixm_private.beta_checks_due),
      'rules_started_at', null, -- still expected by the previously published admin page
      'bonus_enabled', coalesce((select s.enabled from sixm_private.beta_bonus_settings s), false),
      'roles_pending', (select count(*) from sixm_private.discord_role_sync r where not r.settled),
      'role_error', (select r.last_error from sixm_private.discord_role_sync r where not r.settled and r.last_error is not null order by r.updated_at desc limit 1),
      'draws', (select coalesce(jsonb_agg(sixm_private.beta_draw_result(d.id) order by d.created_at desc, d.id), '[]'::jsonb)
        from (select id, created_at from public.beta_draws order by created_at desc, id limit 10) d))
    from sixm_private.beta_pool p);
end $$;

-- Retired before first use. It changes nothing, also when pressed on the previously published admin page.
create or replace function public.beta_signup_rules_start(_admin uuid)
returns timestamptz language sql stable security definer set search_path = '' as $$ select null::timestamptz $$;
comment on function public.beta_signup_rules_start(uuid) is 'DEPRECATED: Discord is optional again. Does nothing.';
comment on table sixm_private.beta_signup_rules is 'DEPRECATED: never started and no longer read.';
comment on view sixm_private.beta_entry is 'DEPRECATED: replaced by beta_ticket_parts.';

alter table public.discord_oauth_states drop constraint discord_oauth_states_return_path_check;
alter table public.discord_oauth_states add constraint discord_oauth_states_return_path_check check (return_path in ('/account', '/tester', '/welcome'));

-- Every way a connection changes ends here, so no caller can forget the role.
create function sixm_private.discord_role_track()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' or (tg_op = 'UPDATE' and old.discord_id <> new.discord_id) then
    -- Never tried means Discord never gave it, so there is nothing to take away.
    delete from sixm_private.discord_role_sync where discord_id = old.discord_id and not attempted;
    update sixm_private.discord_role_sync set desired = false, settled = false, attempts = 0, next_attempt_at = now(), last_error = null, updated_at = now()
    where discord_id = old.discord_id and desired;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  if new.member then
    insert into sixm_private.discord_role_sync as r (discord_id, user_id, desired) values (new.discord_id, new.user_id, true)
    on conflict (discord_id) do update set user_id = excluded.user_id, desired = true, settled = false, attempts = 0, next_attempt_at = now(), last_error = null, updated_at = now()
    where not r.desired or r.user_id <> excluded.user_id;
  else
    delete from sixm_private.discord_role_sync where discord_id = new.discord_id and not attempted;
    update sixm_private.discord_role_sync set desired = false, settled = false, attempts = 0, next_attempt_at = now(), last_error = null, updated_at = now()
    where discord_id = new.discord_id and desired;
  end if;
  return new;
end $$;
revoke all on function sixm_private.discord_role_track() from public, anon, authenticated, service_role;
create trigger sixm_discord_role_track after insert or update of discord_id, member or delete on public.discord_links
  for each row execute function sixm_private.discord_role_track();
insert into sixm_private.discord_role_sync (discord_id, user_id, desired)
  select d.discord_id, d.user_id, true from public.discord_links d where d.member;

-- Hands the server role changes to make. A lease keeps two runs from working on the same account.
create function public.discord_role_claim(_limit integer, _user uuid default null)
returns table (discord_id text, desired boolean) language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  return query
  with picked as (
    select r.discord_id from sixm_private.discord_role_sync r
    where not r.settled and r.next_attempt_at <= clock_timestamp() and (r.leased_until is null or r.leased_until < clock_timestamp())
      and (_user is null or r.user_id = _user)
    order by r.next_attempt_at, r.discord_id limit least(greatest(coalesce(_limit, 1), 1), 20) for update skip locked
  )
  update sixm_private.discord_role_sync r set attempted = true, attempts = r.attempts + 1, leased_until = clock_timestamp() + interval '1 minute'
  from picked p where r.discord_id = p.discord_id returning r.discord_id, r.desired;
end $$;

-- Records Discord's answer. An answer about an older wish releases the lease and changes nothing else.
create function public.discord_role_settle(_discord text, _desired boolean, _error text, _retry_seconds integer)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  update sixm_private.discord_role_sync r set leased_until = null, updated_at = clock_timestamp(),
    settled = case when r.desired = _desired then _error is null else r.settled end,
    last_error = case when r.desired = _desired then left(_error, 40) else r.last_error end,
    next_attempt_at = case when r.desired = _desired and _error is not null
      then clock_timestamp() + make_interval(secs => greatest(coalesce(_retry_seconds, 0), least(60 * power(2, least(r.attempts, 9)), 21600)))
      else r.next_attempt_at end
  where r.discord_id = _discord;
  if not found then return false; end if;
  delete from sixm_private.discord_role_sync r where r.discord_id = _discord and not r.desired and r.settled;
  return true;
end $$;

-- A membership check also sees the member's roles: someone who left and returned has lost it.
create function public.discord_role_seen(_user uuid, _present boolean)
returns void language sql security definer set search_path = '' as $$
  update sixm_private.discord_role_sync r set settled = _present, attempted = r.attempted or _present, attempts = 0, next_attempt_at = now(), last_error = null, updated_at = now()
  where r.user_id = _user and r.desired and r.settled <> _present
$$;

create function public.discord_role_state(_user uuid)
returns text language sql stable security definer set search_path = '' as $$
  select coalesce((select case when r.settled then 'verified' else 'pending' end from sixm_private.discord_role_sync r
    join public.discord_links d on d.discord_id = r.discord_id and d.user_id = r.user_id
    where r.user_id = _user and r.desired), 'none')
$$;

-- A small batch of older memberships for the hourly check, oldest first.
create function public.discord_sync_claim(_limit integer)
returns table (user_id uuid, guild_id text, tokens_cipher text) language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
begin
  return query
  with picked as (
    select d.user_id from public.discord_links d
    where d.member and greatest(coalesce(d.checked_at, '-infinity'), coalesce(d.recheck_attempt_at, '-infinity')) <= now() - interval '24 hours'
    order by d.checked_at nulls first, d.user_id limit least(greatest(coalesce(_limit, 1), 1), 20) for update of d skip locked
  )
  update public.discord_links d set recheck_attempt_at = clock_timestamp() from picked p where d.user_id = p.user_id
  returning d.user_id, d.guild_id, d.tokens_cipher;
end $$;
revoke all on function public.discord_role_claim(integer, uuid), public.discord_role_settle(text, boolean, text, integer), public.discord_role_seen(uuid, boolean),
  public.discord_role_state(uuid), public.discord_sync_claim(integer) from public, anon, authenticated;
grant execute on function public.discord_role_claim(integer, uuid), public.discord_role_settle(text, boolean, text, integer), public.discord_role_seen(uuid, boolean),
  public.discord_role_state(uuid), public.discord_sync_claim(integer) to service_role;

create or replace function public.discord_account_deleted() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.discord_oauth_states where user_id = old.id;
  delete from public.discord_links where user_id = old.id;
  delete from sixm_private.beta_onboarding where user_id = old.id;
  return old;
end $$;