create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    (_user_id = (select auth.uid()) or (select auth.role()) = 'service_role')
    and exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

drop policy "Anyone can read creator names" on public.creators;

create policy "Visitors read creators of approved scripts" on public.creators
  for select to anon using (
    user_id in (select creator_id from public.scripts where status = 'approved')
  );

create policy "Members read listed creators, themselves and admin-visible creators" on public.creators
  for select to authenticated using (
    user_id in (select creator_id from public.scripts where status = 'approved')
    or user_id = (select auth.uid())
    or (select public.has_role((select auth.uid()), 'admin'))
  );