create type public.app_role as enum ('admin');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users read their own roles" on public.user_roles
  for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create table public.creators (
  user_id uuid primary key,
  display_name text not null check (char_length(display_name) between 3 and 32),
  created_at timestamptz not null default now()
);
create unique index creators_display_name_key on public.creators (lower(display_name));
grant select on public.creators to anon, authenticated;
grant all on public.creators to service_role;
alter table public.creators enable row level security;
create policy "Anyone can read creator names" on public.creators
  for select to anon, authenticated using (true);

create table public.scripts (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.creators(user_id) on delete cascade,
  slug text not null unique,
  title text not null check (char_length(title) between 3 and 80),
  summary text not null check (char_length(summary) between 10 and 160),
  description text not null check (char_length(description) between 20 and 8000),
  install_guide text not null default '' check (char_length(install_guide) <= 8000),
  category text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'unpublished')),
  review_note text,
  download_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz
);
create index scripts_creator_id_idx on public.scripts (creator_id, created_at desc);
create index scripts_status_published_idx on public.scripts (status, published_at desc, id);
grant select on public.scripts to anon, authenticated;
grant all on public.scripts to service_role;
alter table public.scripts enable row level security;
create policy "Visitors read approved scripts" on public.scripts
  for select to anon using (status = 'approved');
create policy "Members read approved, own and admin-visible scripts" on public.scripts
  for select to authenticated using (
    status = 'approved'
    or creator_id = (select auth.uid())
    or (select public.has_role((select auth.uid()), 'admin'))
  );

create table public.script_versions (
  id uuid primary key default gen_random_uuid(),
  script_id uuid not null references public.scripts(id) on delete cascade,
  version text not null check (char_length(version) between 1 and 20),
  changelog text not null default '' check (char_length(changelog) <= 2000),
  file_path text not null unique,
  file_name text not null,
  file_size bigint not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  review_note text,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  unique (script_id, version)
);
create index script_versions_script_idx on public.script_versions (script_id, created_at desc);
create index script_versions_status_idx on public.script_versions (status, created_at);
grant select on public.script_versions to anon, authenticated;
grant all on public.script_versions to service_role;
alter table public.script_versions enable row level security;
create policy "Visitors read approved versions" on public.script_versions
  for select to anon using (
    status = 'approved'
    and script_id in (select id from public.scripts where status = 'approved')
  );
create policy "Members read approved, own and admin-visible versions" on public.script_versions
  for select to authenticated using (
    (status = 'approved' and script_id in (select id from public.scripts where status = 'approved'))
    or script_id in (select id from public.scripts where creator_id = (select auth.uid()))
    or (select public.has_role((select auth.uid()), 'admin'))
  );

create table public.script_downloads (
  user_id uuid not null,
  script_id uuid not null references public.scripts(id) on delete cascade,
  version text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, script_id)
);
create index script_downloads_script_idx on public.script_downloads (script_id);
grant select on public.script_downloads to authenticated;
grant all on public.script_downloads to service_role;
alter table public.script_downloads enable row level security;
create policy "Members read their own library" on public.script_downloads
  for select to authenticated using (user_id = (select auth.uid()));

create table public.script_reports (
  id uuid primary key default gen_random_uuid(),
  script_id uuid not null references public.scripts(id) on delete cascade,
  reporter_id uuid not null,
  reason text not null check (char_length(reason) between 10 and 1000),
  status text not null default 'open' check (status in ('open', 'resolved')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index script_reports_script_idx on public.script_reports (script_id);
create unique index script_reports_one_open_idx on public.script_reports (script_id, reporter_id) where status = 'open';
create index script_reports_status_idx on public.script_reports (status, created_at);
grant select on public.script_reports to authenticated;
grant all on public.script_reports to service_role;
alter table public.script_reports enable row level security;
create policy "Admins read reports" on public.script_reports
  for select to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

create or replace function public.record_script_download(_user_id uuid, _script_id uuid, _version text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  _is_new boolean;
begin
  insert into public.script_downloads (user_id, script_id, version)
  values (_user_id, _script_id, _version)
  on conflict (user_id, script_id)
  do update set version = excluded.version, updated_at = now()
  returning (xmax = 0) into _is_new;
  if _is_new then
    update public.scripts set download_count = download_count + 1 where id = _script_id;
  end if;
end;
$$;
revoke execute on function public.record_script_download(uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.record_script_download(uuid, uuid, text) to service_role;

create policy "Creators upload script files to their own folder" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'script-files'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );