-- The version inside a canonical release object name, or null when the name is not canonical
-- or the version is below 0.20.12. Pure text check, no data access.
create function public.tester_release_version(_name text)
returns text
language sql
immutable
set search_path = ''
as $$
  select m[1] || '.' || m[2] || '.' || m[3]
  from pg_catalog.regexp_match(
    _name collate "C",
    '^windows-x64/SIXM_(0|[1-9][0-9]{0,3})\.(0|[1-9][0-9]{0,3})\.(0|[1-9][0-9]{0,3})_Windows_x64\.zip$'
  ) as m
  where array[m[1]::integer, m[2]::integer, m[3]::integer] >= array[0, 20, 12]
$$;
revoke execute on function public.tester_release_version(text) from public, anon;
grant execute on function public.tester_release_version(text) to authenticated, service_role;

create table public.tester_releases (
  version text primary key
    check (public.tester_release_version('windows-x64/SIXM_' || version || '_Windows_x64.zip') = version),
  bytes bigint not null check (bytes between 1 and 41943040),
  sha256 text not null check ((sha256 collate "C") ~ '^[0-9a-f]{64}$'),
  signature text not null check ((signature collate "C") ~ '^[A-Za-z0-9+/]{512}$'),
  active boolean not null default false,
  published_by uuid not null,
  created_at timestamptz not null default now()
);
create unique index tester_releases_one_active on public.tester_releases (active) where active;
revoke all on public.tester_releases from public, anon, authenticated;
grant all on public.tester_releases to service_role;
-- RLS on with no policies: no signed-in or anonymous caller can read or write the table directly.
alter table public.tester_releases enable row level security;

-- Path of the active release for the calling approved tester or admin, otherwise null.
create function public.tester_active_release_path()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select 'windows-x64/SIXM_' || t.version || '_Windows_x64.zip'
  from public.tester_releases t
  where t.active and public.can_download_tester_build()
$$;
revoke execute on function public.tester_active_release_path() from public, anon;
grant execute on function public.tester_active_release_path() to authenticated, service_role;

-- Launcher contract: the signed manifest of the active release, or null.
create function public.sixm_windows_update()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select pg_catalog.jsonb_build_object(
    'version', t.version, 'bytes', t.bytes, 'sha256', t.sha256, 'signature', t.signature
  )
  from public.tester_releases t
  where t.active and public.can_download_tester_build()
$$;
revoke execute on function public.sixm_windows_update() from public, anon, service_role;
grant execute on function public.sixm_windows_update() to authenticated;

-- Atomic activation, callable by the server only after it verified the admin, the signature and the file.
create function public.tester_release_activate(_version text, _bytes bigint, _sha256 text, _signature text, _admin uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.tester_releases%rowtype;
  v_new integer[];
  v_max integer[];
begin
  if _version is null or _bytes is null or _sha256 is null or _signature is null or _admin is null
    or public.tester_release_version('windows-x64/SIXM_' || _version || '_Windows_x64.zip') is distinct from _version then
    return 'invalid';
  end if;
  if not exists (select 1 from public.user_roles r where r.user_id = _admin and r.role = 'admin') then
    return 'forbidden';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('sixm_tester_release'));
  select * into v_row from public.tester_releases t where t.version = _version;
  if found then
    if v_row.active and v_row.bytes = _bytes and v_row.sha256 = _sha256 and v_row.signature = _signature then
      return 'already_active';
    end if;
    return 'not_newer';
  end if;
  v_new := pg_catalog.string_to_array(_version, '.')::integer[];
  select max(pg_catalog.string_to_array(t.version, '.')::integer[]) into v_max from public.tester_releases t;
  if v_max is not null and v_new <= v_max then
    return 'not_newer';
  end if;
  update public.tester_releases t set active = false where t.active;
  insert into public.tester_releases (version, bytes, sha256, signature, active, published_by)
  values (_version, _bytes, _sha256, _signature, true, _admin);
  return 'activated';
end;
$$;
revoke execute on function public.tester_release_activate(text, bigint, text, text, uuid) from public, anon, authenticated;
grant execute on function public.tester_release_activate(text, bigint, text, text, uuid) to service_role;

-- Storage: new release objects only. No update or delete policy, so uploaded releases are immutable.
create policy "Admins upload signed tester releases" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'sixm-testers'
    and public.tester_release_version(name) is not null
    and (select public.has_role((select auth.uid()), 'admin'::public.app_role))
  );
create policy "Testers read the active release, admins their own uploads" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'sixm-testers'
    and (
      name = (select public.tester_active_release_path())
      or (
        owner_id = ((select auth.uid()))::text
        and public.tester_release_version(name) is not null
        and (select public.has_role((select auth.uid()), 'admin'::public.app_role))
      )
    )
  );