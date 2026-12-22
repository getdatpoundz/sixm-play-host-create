create table public.tester_access (
  user_id uuid primary key,
  status text not null default 'pending' check (status in ('pending', 'approved', 'revoked')),
  requested_at timestamptz,
  decided_at timestamptz,
  decided_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index tester_access_status_idx on public.tester_access (status);
grant select on public.tester_access to authenticated;
grant all on public.tester_access to service_role;
alter table public.tester_access enable row level security;
create policy "Members read their own tester access, admins read all" on public.tester_access
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  );

-- True when the signed-in caller is an approved tester or an admin. Takes no argument on purpose:
-- it can only ever answer for the caller's own verified identity.
create or replace function public.can_download_tester_build()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select (select auth.uid()) is not null and (
    exists (select 1 from public.tester_access t where t.user_id = (select auth.uid()) and t.status = 'approved')
    or exists (select 1 from public.user_roles r where r.user_id = (select auth.uid()) and r.role = 'admin')
  )
$$;
revoke execute on function public.can_download_tester_build() from public, anon;
grant execute on function public.can_download_tester_build() to authenticated, service_role;

create policy "Testers and admins read the tester build" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'sixm-testers'
    and name = 'SIXM_0.20.5_Windows_x64.zip'
    and (select public.can_download_tester_build())
  );
create policy "Admins upload the tester build" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'sixm-testers'
    and name = 'SIXM_0.20.5_Windows_x64.zip'
    and (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  );
create policy "Admins replace the tester build" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'sixm-testers'
    and name = 'SIXM_0.20.5_Windows_x64.zip'
    and (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  )
  with check (
    bucket_id = 'sixm-testers'
    and name = 'SIXM_0.20.5_Windows_x64.zip'
    and (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  );

-- The account list gains the tester status and two tester filters. The return type changes,
-- so the function is replaced; name and arguments stay the same.
drop function public.admin_list_accounts(text, text, integer, integer, integer);
create function public.admin_list_accounts(_search text, _filter text, _days integer, _limit integer, _offset integer)
returns table (
  account_id uuid,
  account_email text,
  registered_at timestamptz,
  confirmed_at timestamptz,
  last_seen_at timestamptz,
  is_suspended boolean,
  is_admin boolean,
  script_count bigint,
  tester_status text,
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
    t.status,
    count(*) over ()
  from auth.users u
  left join public.tester_access t on t.user_id = u.id
  where (_search = '' or position(lower(_search) in lower(u.email::text)) > 0)
    and (_days <= 0 or u.created_at >= now() - make_interval(days => _days))
    and (case _filter
      when 'confirmed' then u.email_confirmed_at is not null
      when 'unconfirmed' then u.email_confirmed_at is null
      when 'suspended' then coalesce(u.banned_until > now(), false)
      when 'admins' then exists (select 1 from public.user_roles r where r.user_id = u.id and r.role = 'admin')
      when 'testers' then t.status = 'approved'
      when 'tester_requests' then t.status = 'pending'
      else true
    end)
  order by u.created_at desc, u.id
  limit least(greatest(_limit, 1), 1000)
  offset greatest(_offset, 0)
$$;
revoke execute on function public.admin_list_accounts(text, text, integer, integer, integer) from public, anon, authenticated;
grant execute on function public.admin_list_accounts(text, text, integer, integer, integer) to service_role;