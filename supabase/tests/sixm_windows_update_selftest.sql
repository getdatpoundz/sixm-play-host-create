-- Rollback-only self-test for the signed tester release rules: public.sixm_windows_update, the atomic
-- activation and the storage path rule. Tester ids are synthetic; the only real value read is the id of
-- one existing admin, which is never written. It always ends with an exception that carries the results,
-- so nothing is kept. Run it as a migration; it must fail with SIXM_UPDATE_SELFTEST ... fail=0.
do $t$
#variable_conflict use_column
declare
  u uuid := gen_random_uuid(); x uuid := gen_random_uuid(); a uuid;
  r jsonb; s text; n int; v_ok boolean; res text; bad text;
  sig text := repeat('A', 512); sha text := repeat('a', 64); sha2 text := repeat('b', 64);
  p text := 'windows-x64/SIXM_0.20.12_Windows_x64.zip';
begin
  create temp table t (id serial, name text, ok boolean, got text) on commit drop;
  select user_id into a from public.user_roles where role = 'admin' limit 1;
  insert into t(name, ok, got) values ('an admin exists', a is not null, '');
  insert into t(name, ok, got) values ('starts with no release', (select count(*) from public.tester_releases) = 0, '');

  -- object names
  insert into t(name, ok, got) values ('canonical name accepted', public.tester_release_version(p) = '0.20.12' and public.tester_release_version('windows-x64/SIXM_1.0.9999_Windows_x64.zip') = '1.0.9999', '');
  v_ok := true;
  foreach bad in array array[
    'windows-x64/SIXM_0.20.11_Windows_x64.zip', 'windows-x64/SIXM_0.20.5_Windows_x64.zip', 'SIXM_0.20.12_Windows_x64.zip',
    'windows-x64/SIXM_0.20.012_Windows_x64.zip', 'windows-x64/SIXM_00.20.12_Windows_x64.zip', 'windows-x64/SIXM_0.20_Windows_x64.zip',
    'windows-x64/SIXM_0.20.12.1_Windows_x64.zip', 'windows-x64/SIXM_0.20.12345_Windows_x64.zip', 'windows-x64/sixm_0.20.12_windows_x64.zip',
    'windows-x64/SIXM_0.20.12_Windows_x64.zip.exe', 'windows-x64/x/SIXM_0.20.12_Windows_x64.zip', 'windows-x64/SIXM_0.20.12_Windows_x64.json',
    E'windows-x64/SIXM_0.20.12_Windows_x64.zip\n', 'windows-x64/SIXM_v0.20.12_Windows_x64.zip'
  ] loop
    if public.tester_release_version(bad) is not null then v_ok := false; res := bad; end if;
  end loop;
  insert into t(name, ok, got) values ('non-canonical or too old names refused', v_ok, coalesce(res, ''));

  -- no caller, no release
  r := public.sixm_windows_update();
  insert into t(name, ok, got) values ('no caller: null', r is null, r::text);
  insert into public.tester_access (user_id, status) values (u, 'approved');
  perform set_config('request.jwt.claims', jsonb_build_object('sub', u)::text, true);
  r := public.sixm_windows_update();
  insert into t(name, ok, got) values ('approved tester, no release: null', r is null and public.tester_active_release_path() is null, r::text);

  -- activation
  s := public.tester_release_activate('0.20.12', 36600000, sha, sig, x);
  insert into t(name, ok, got) values ('non-admin cannot activate', s = 'forbidden', s);
  s := public.tester_release_activate('0.20.11', 36600000, sha, sig, a);
  insert into t(name, ok, got) values ('version below 0.20.12 invalid', s = 'invalid', s);
  s := public.tester_release_activate('0.20.012', 36600000, sha, sig, a);
  insert into t(name, ok, got) values ('leading zero invalid', s = 'invalid', s);
  s := public.tester_release_activate(null, 36600000, sha, sig, a);
  insert into t(name, ok, got) values ('null version invalid', s = 'invalid', s);
  insert into t(name, ok, got) values ('nothing stored by refused calls', (select count(*) from public.tester_releases) = 0, '');
  s := public.tester_release_activate('0.20.12', 36600000, sha, sig, a);
  insert into t(name, ok, got) values ('first release activated', s = 'activated', s);
  r := public.sixm_windows_update();
  insert into t(name, ok, got) values ('tester gets the exact manifest', r = jsonb_build_object('version', '0.20.12', 'bytes', 36600000, 'sha256', sha, 'signature', sig) and jsonb_typeof(r) = 'object' and jsonb_typeof(r -> 'bytes') = 'number', r::text);
  insert into t(name, ok, got) values ('active path for tester', public.tester_active_release_path() = p, '');
  s := public.tester_release_activate('0.20.12', 36600000, sha, sig, a);
  insert into t(name, ok, got) values ('same release again: already_active', s = 'already_active', s);
  s := public.tester_release_activate('0.20.12', 36600000, sha2, sig, a);
  insert into t(name, ok, got) values ('same version, other content refused', s = 'not_newer', s);
  s := public.tester_release_activate('0.21.0', 36600001, sha2, sig, a);
  insert into t(name, ok, got) values ('newer release activated', s = 'activated', s);
  s := public.tester_release_activate('0.20.13', 36600000, sha, sig, a);
  insert into t(name, ok, got) values ('older than newest refused', s = 'not_newer', s);
  s := public.tester_release_activate('0.100.0', 5, sha, sig, a);
  insert into t(name, ok, got) values ('versions compare as numbers', s = 'activated', s);
  s := public.tester_release_activate('0.21.0', 36600001, sha2, sig, a);
  insert into t(name, ok, got) values ('retired release cannot return', s = 'not_newer', s);
  select count(*) into n from public.tester_releases where active;
  r := public.sixm_windows_update();
  insert into t(name, ok, got) values ('exactly one active, the newest; old rows kept', n = 1 and r ->> 'version' = '0.100.0' and (select count(*) from public.tester_releases) = 3, r::text);
  begin
    insert into public.tester_releases (version, bytes, sha256, signature, active, published_by) values ('0.200.0', 5, sha, sig, true, a);
    insert into t(name, ok, got) values ('second active row refused', false, '');
  exception when unique_violation then
    insert into t(name, ok, got) values ('second active row refused', true, '');
  end;
  begin
    insert into public.tester_releases (version, bytes, sha256, signature, published_by) values ('0.200.0', 41943041, sha, sig, a);
    insert into t(name, ok, got) values ('oversized release refused', false, '');
  exception when check_violation then
    insert into t(name, ok, got) values ('oversized release refused', true, '');
  end;
  begin
    insert into public.tester_releases (version, bytes, sha256, signature, published_by) values ('0.200.0', 5, upper(sha), sig, a);
    insert into t(name, ok, got) values ('uppercase digest refused', false, '');
  exception when check_violation then
    insert into t(name, ok, got) values ('uppercase digest refused', true, '');
  end;

  -- access
  perform set_config('request.jwt.claims', jsonb_build_object('sub', x)::text, true);
  insert into t(name, ok, got) values ('regular account: null', public.sixm_windows_update() is null and public.tester_active_release_path() is null, '');
  insert into public.tester_access (user_id, status) values (x, 'pending');
  insert into t(name, ok, got) values ('pending request: null', public.sixm_windows_update() is null, '');
  update public.tester_access set status = 'revoked' where user_id = u;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', u)::text, true);
  insert into t(name, ok, got) values ('revoked tester: null', public.sixm_windows_update() is null and public.tester_active_release_path() is null, '');
  perform set_config('request.jwt.claims', jsonb_build_object('sub', a)::text, true);
  insert into t(name, ok, got) values ('admin gets the manifest', public.sixm_windows_update() ->> 'version' = '0.100.0', '');
  perform set_config('request.jwt.claims', '', true);
  insert into t(name, ok, got) values ('signed out again: null', public.sixm_windows_update() is null, '');

  -- privileges
  insert into t(name, ok, got) values ('update check: authenticated only', has_function_privilege('authenticated', 'public.sixm_windows_update()', 'execute') and not has_function_privilege('anon', 'public.sixm_windows_update()', 'execute'), '');
  insert into t(name, ok, got) values ('activation: server only', has_function_privilege('service_role', 'public.tester_release_activate(text,bigint,text,text,uuid)', 'execute') and not has_function_privilege('authenticated', 'public.tester_release_activate(text,bigint,text,text,uuid)', 'execute') and not has_function_privilege('anon', 'public.tester_release_activate(text,bigint,text,text,uuid)', 'execute'), '');
  insert into t(name, ok, got) values ('table: no direct access, rls on, no policies', not has_table_privilege('authenticated', 'public.tester_releases', 'select,insert,update,delete') and not has_table_privilege('anon', 'public.tester_releases', 'select,insert,update,delete') and (select relrowsecurity from pg_class where oid = 'public.tester_releases'::regclass) and (select count(*) from pg_policies where schemaname = 'public' and tablename = 'tester_releases') = 0, '');
  insert into t(name, ok, got) values ('storage: releases cannot be replaced or deleted', (select count(*) from pg_policies where schemaname = 'storage' and tablename = 'objects' and cmd in ('UPDATE', 'DELETE', 'ALL') and (coalesce(qual, '') || coalesce(with_check, '')) like '%tester_release%') = 0 and (select count(*) from pg_policies where schemaname = 'storage' and tablename = 'objects' and cmd = 'DELETE' and coalesce(qual, '') like '%sixm-testers%') = 0, '');
  insert into t(name, ok, got) values ('old 0.20.5 rules unchanged', (select count(*) from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname in ('Testers and admins read the tester build', 'Admins upload the tester build', 'Admins replace the tester build') and (coalesce(qual, '') || coalesce(with_check, '')) like '%SIXM_0.20.5_Windows_x64.zip%') = 3, '');

  select 'pass=' || count(*) filter (where coalesce(t.ok, false)) || ' fail=' || count(*) filter (where not coalesce(t.ok, false)) || ' FAILED: ' || coalesce(string_agg(t.name || ' => ' || coalesce(t.got, ''), ' | ' order by t.id) filter (where not coalesce(t.ok, false)), 'none') into res from t;
  raise exception 'SIXM_UPDATE_SELFTEST %', res;
end;
$t$;
