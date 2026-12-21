create table public.admin_actions (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null,
  admin_email text not null,
  action text not null,
  target_user_id uuid not null,
  target_email text not null,
  created_at timestamptz not null default now()
);
create index admin_actions_created_at_idx on public.admin_actions (created_at desc);
grant select on public.admin_actions to authenticated;
grant all on public.admin_actions to service_role;
alter table public.admin_actions enable row level security;
create policy "Admins read the admin log" on public.admin_actions
  for select to authenticated
  using ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));

create or replace function public.admin_signup_stats()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'total', count(*),
    'today', count(*) filter (where u.created_at >= date_trunc('day', now())),
    'last7', count(*) filter (where u.created_at >= now() - interval '7 days'),
    'last30', count(*) filter (where u.created_at >= now() - interval '30 days'),
    'confirmed', count(*) filter (where u.email_confirmed_at is not null),
    'suspended', count(*) filter (where u.banned_until > now()),
    'daily', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'day', to_char(d.day, 'YYYY-MM-DD'),
        'count', (select count(*) from auth.users x where x.created_at >= d.day and x.created_at < d.day + interval '1 day')
      ) order by d.day), '[]'::jsonb)
      from generate_series(date_trunc('day', now()) - interval '29 days', date_trunc('day', now()), interval '1 day') as d(day)
    )
  )
  from auth.users u
$$;

create or replace function public.admin_list_accounts(_search text, _filter text, _days integer, _limit integer, _offset integer)
returns table (
  account_id uuid,
  account_email text,
  registered_at timestamptz,
  confirmed_at timestamptz,
  last_seen_at timestamptz,
  is_suspended boolean,
  is_admin boolean,
  script_count bigint,
  total_count bigint
)
language sql
stable
security definer
set search_path = public
as $$
  select
    u.id,
    u.email::text,
    u.created_at,
    u.email_confirmed_at,
    u.last_sign_in_at,
    coalesce(u.banned_until > now(), false),
    exists (select 1 from public.user_roles r where r.user_id = u.id and r.role = 'admin'),
    (select count(*) from public.scripts s where s.creator_id = u.id),
    count(*) over ()
  from auth.users u
  where (_search = '' or position(lower(_search) in lower(u.email::text)) > 0)
    and (_days <= 0 or u.created_at >= now() - make_interval(days => _days))
    and (case _filter
      when 'confirmed' then u.email_confirmed_at is not null
      when 'unconfirmed' then u.email_confirmed_at is null
      when 'suspended' then coalesce(u.banned_until > now(), false)
      when 'admins' then exists (select 1 from public.user_roles r where r.user_id = u.id and r.role = 'admin')
      else true
    end)
  order by u.created_at desc, u.id
  limit least(greatest(_limit, 1), 1000)
  offset greatest(_offset, 0)
$$;

revoke execute on function public.admin_signup_stats() from public, anon, authenticated;
revoke execute on function public.admin_list_accounts(text, text, integer, integer, integer) from public, anon, authenticated;
grant execute on function public.admin_signup_stats() to service_role;
grant execute on function public.admin_list_accounts(text, text, integer, integer, integer) to service_role;