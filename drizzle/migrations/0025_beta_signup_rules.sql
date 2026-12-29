-- The moment the new signup rules began. No row: not started, and every confirmed account is entered as before.
create table sixm_private.beta_signup_rules (
  singleton boolean primary key default true check (singleton),
  starts_at timestamptz not null default now(),
  started_by uuid not null
);
alter table sixm_private.beta_signup_rules enable row level security;
revoke all on sixm_private.beta_signup_rules from public, anon, authenticated, service_role;

-- One definition of a complete signup, used by the ticket page, the pool and the checks before a draw.
create view sixm_private.beta_entry as
  select a.user_id, r.starts_at is not null and u.created_at >= r.starts_at as new_rules,
    p.display_name is not null as named, d.user_id is not null as member,
    d.checked_at, d.recheck_attempt_at
  from sixm_private.beta_accounts a
  join auth.users u on u.id = a.user_id
  left join sixm_private.beta_signup_rules r on r.singleton
  left join public.profiles p on p.user_id = a.user_id
  left join (public.discord_links d join public.discord_config c on c.singleton and c.guild_id = d.guild_id)
    on d.user_id = a.user_id and d.member;

create or replace view sixm_private.beta_pool as
  select a.user_id, (1 + coalesce(c.qualified, 0))::integer as tickets
  from sixm_private.beta_accounts a
  left join (select inviter_id, count(*) as qualified from sixm_private.beta_credits group by inviter_id) c on c.inviter_id = a.user_id
  where not exists (select 1 from public.tester_access t where t.user_id = a.user_id and t.status <> 'pending')
    and not exists (select 1 from public.user_roles r where r.user_id = a.user_id and r.role = 'admin'::public.app_role)
    and not exists (select 1 from public.beta_draw_winners w where w.user_id = a.user_id)
    and exists (select 1 from sixm_private.beta_entry e where e.user_id = a.user_id and (not e.new_rules or (e.named and e.member)));

-- Referrals behind current entrants, plus new accounts whose own ticket rests on their membership.
create or replace view sixm_private.beta_checks_due as
  select c.invited_id from sixm_private.beta_credits c join sixm_private.beta_pool p on p.user_id = c.inviter_id
  where greatest(coalesce(c.checked_at, '-infinity'), coalesce(c.recheck_attempt_at, '-infinity')) <= now() - interval '24 hours'
  union
  select e.user_id from sixm_private.beta_entry e join sixm_private.beta_pool p on p.user_id = e.user_id
  where e.new_rules and greatest(coalesce(e.checked_at, '-infinity'), coalesce(e.recheck_attempt_at, '-infinity')) <= now() - interval '24 hours';
revoke all on sixm_private.beta_entry, sixm_private.beta_pool, sixm_private.beta_checks_due from public, anon, authenticated, service_role;

create or replace function public.beta_tickets()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid()); v_code text; v_qualified integer; v_discord integer; v_email integer; v_entry record; v_complete boolean;
begin
  select e.new_rules, e.named, e.member into v_entry from sixm_private.beta_entry e where e.user_id = v_uid;
  if v_uid is null or not found then return null; end if;
  v_complete := not v_entry.new_rules or (v_entry.named and v_entry.member);
  v_code := sixm_private.invite_code(v_uid);
  if v_code is null then return null; end if;
  v_qualified := sixm_private.beta_referrals(v_uid);
  select count(*) - v_qualified into v_discord from public.invites i
    join sixm_private.beta_accounts a on a.user_id = i.invited_id where i.inviter_id = v_uid;
  select count(*) into v_email from public.invites i join auth.users u on u.id = i.invited_id
    where i.inviter_id = v_uid and u.email_confirmed_at is null and u.deleted_at is null
      and (u.banned_until is null or u.banned_until <= now());
  return jsonb_build_object('code', v_code, 'base', case when v_complete then 1 else 0 end, 'qualified', v_qualified,
    'tickets', case when v_complete then 1 + v_qualified else 0 end,
    'complete', v_complete, 'needs_name', not v_entry.named, 'needs_discord', not v_entry.member,
    'awaiting_discord', greatest(v_discord, 0), 'awaiting_email', v_email,
    'entered', exists (select 1 from sixm_private.beta_pool p where p.user_id = v_uid),
    'selected', exists (select 1 from public.beta_draw_winners w where w.user_id = v_uid));
end $$;

create or replace function public.beta_draw_overview(_admin uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not sixm_private.beta_is_admin(_admin) then return null; end if;
  return (select jsonb_build_object('entrants', count(*), 'tickets', coalesce(sum(p.tickets), 0),
      'checks_due', (select count(*) from sixm_private.beta_checks_due),
      'rules_started_at', (select r.starts_at from sixm_private.beta_signup_rules r),
      'draws', (select coalesce(jsonb_agg(sixm_private.beta_draw_result(d.id) order by d.created_at desc, d.id), '[]'::jsonb)
        from (select id, created_at from public.beta_draws order by created_at desc, id limit 10) d))
    from sixm_private.beta_pool p);
end $$;

-- Starts the new rules once. A second press changes nothing, so the starting moment can never move.
create function public.beta_signup_rules_start(_admin uuid)
returns timestamptz language plpgsql security definer set search_path = '' as $$
begin
  if not sixm_private.beta_is_admin(_admin) then return null; end if;
  insert into sixm_private.beta_signup_rules (started_by) values (_admin) on conflict (singleton) do nothing;
  if found then
    insert into public.admin_actions (admin_id, admin_email, action, target_user_id, target_email)
    select _admin, coalesce(u.email, ''), 'start_signup_rules', _admin, 'Name and Discord required' from auth.users u where u.id = _admin;
  end if;
  return (select r.starts_at from sixm_private.beta_signup_rules r);
end $$;
revoke all on function public.beta_signup_rules_start(uuid) from public, anon, authenticated;
grant execute on function public.beta_signup_rules_start(uuid) to service_role;