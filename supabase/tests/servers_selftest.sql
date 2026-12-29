-- Rollback-only self-test for membership plans, servers and server licenses. Synthetic account ids only;
-- it never reads or changes real accounts. It always ends with an exception that carries the results, so
-- nothing it writes is kept. Run it as a migration; it must fail with SERVERS_SELFTEST ... fail=0.
do $t$
declare
  a uuid := gen_random_uuid(); b uuid := gen_random_uuid();
  v1 text := encode(sha256('license-1'), 'hex'); v2 text := encode(sha256('license-2'), 'hex'); v3 text := encode(sha256('license-3'), 'hex');
  slug_a text := 'selftest-' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12);
  r jsonb; sid uuid; n int; n2 int; n3 int; res text;
  f_create constant text := 'public.server_create(uuid,text,text,text,text,text,text,integer,text,text,text)';
  f_rotate constant text := 'public.server_license_rotate(uuid,uuid,text,text)';
begin
  create temp table t (id serial, name text, ok boolean, got text) on commit drop;
  update public.feature_access set is_public = true; -- rolled back; closed features have their own self-test

  insert into t(name, ok, got) values ('three plans exist', (select count(*) from public.membership_plans where id in ('starter', 'creator', 'network')) = 3, '');
  insert into t(name, ok, got) values ('paid plans cannot be bought', (select bool_and(not purchasable) from public.membership_plans where price_cents > 0), '');
  insert into t(name, ok, got) values ('starter is free', (select price_cents = 0 from public.membership_plans where id = 'starter'), '');
  update public.membership_plans set license_limit = 1 where id = 'starter';

  r := public.server_create(null, slug_a, 'Self Test', '', 'rp', '', '', 32, null, v1, 'abcd');
  insert into t(name, ok, got) values ('no owner: refused', r->>'error' = 'invalid', r::text);
  r := public.server_create(a, slug_a, 'Self Test', '', 'rp', '', '', 33, null, v1, 'abcd');
  insert into t(name, ok, got) values ('rp with 33 seats: refused', r->>'error' = 'invalid', r::text);
  r := public.server_create(a, slug_a, 'Self Test', '', 'duo', '', '', 3, null, v1, 'abcd');
  insert into t(name, ok, got) values ('duo with 3 seats: refused', r->>'error' = 'invalid', r::text);
  r := public.server_create(a, slug_a, 'Self Test', '', 'squad', '', '', 32, null, v1, 'abcd');
  insert into t(name, ok, got) values ('squad with 32 seats: refused', r->>'error' = 'invalid', r::text);
  r := public.server_create(a, slug_a, 'Self Test', '', 'world', '', '', 32, null, v1, 'abcd');
  insert into t(name, ok, got) values ('unknown mode: refused', r->>'error' = 'invalid', r::text);
  r := public.server_create(a, 'Bad Slug', 'Self Test', '', 'rp', '', '', 32, null, v1, 'abcd');
  insert into t(name, ok, got) values ('bad address name: refused', r->>'error' = 'invalid', r::text);
  r := public.server_create(a, slug_a, 'Self Test', '', 'rp', '', '', 32, 'https://example.com/x', v1, 'abcd');
  insert into t(name, ok, got) values ('non-Discord link: refused', r->>'error' = 'invalid', r::text);
  insert into t(name, ok, got) values ('refused attempts store nothing', (select count(*) from public.servers where owner_id = a) = 0, '');

  r := public.server_create(a, slug_a, 'Self Test', 'About', 'rp', 'Europe', 'English', 32, 'https://discord.gg/selftest', v1, 'abcd');
  sid := (r->>'id')::uuid;
  insert into t(name, ok, got) values ('valid server is created', (r->>'ok')::boolean and sid is not null, r::text);
  insert into t(name, ok, got) values ('new server is private and on starter', (select visibility = 'private' and plan_id = 'starter' from public.servers where id = sid), '');
  insert into t(name, ok, got) values ('only the fingerprint is stored', (select verifier = v1 from public.server_licenses where server_id = sid) and (select license_hint = 'abcd' from public.servers where id = sid), '');
  r := public.server_create(a, slug_a || '-2', 'Second', '', 'rp', '', '', 32, null, v2, 'abcd');
  insert into t(name, ok, got) values ('second server on starter: limit', r->>'error' = 'limit', r::text);
  r := public.server_create(b, slug_a, 'Other', '', 'rp', '', '', 32, null, v2, 'abcd');
  insert into t(name, ok, got) values ('taken address name: refused', r->>'error' = 'slug', r::text);
  insert into t(name, ok, got) values ('other account has no server', (select count(*) from public.servers where owner_id = b) = 0, '');

  insert into t(name, ok, got) values ('rotate by another account: refused', not public.server_license_rotate(b, sid, v3, 'ffff'), '');
  insert into t(name, ok, got) values ('refused rotate changes nothing', (select verifier = v1 from public.server_licenses where server_id = sid), '');
  insert into t(name, ok, got) values ('rotate by the owner works', public.server_license_rotate(a, sid, v3, 'ffff'), '');
  insert into t(name, ok, got) values ('old license no longer matches', (select verifier = v3 from public.server_licenses where server_id = sid) and (select license_hint = 'ffff' from public.servers where id = sid) and (select count(*) from public.server_licenses where verifier = v1) = 0, '');

  -- what signed-in accounts and visitors can reach
  perform set_config('request.jwt.claims', jsonb_build_object('sub', a, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.servers where id = sid;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', b, 'role', 'authenticated')::text, true);
  select count(*) into n2 from public.servers where id = sid;
  select count(*) into n3 from public.membership_plans;
  reset role;
  perform set_config('request.jwt.claims', '', true);
  insert into t(name, ok, got) values ('owner reads their server', n = 1, n::text);
  insert into t(name, ok, got) values ('another account cannot read it', n2 = 0, n2::text);
  insert into t(name, ok, got) values ('members read the plan list', n3 >= 3, n3::text);

  insert into t(name, ok, got) values ('clients cannot write servers', not has_table_privilege('authenticated', 'public.servers', 'insert,update,delete') and not has_table_privilege('anon', 'public.servers', 'select,insert,update,delete'), '');
  insert into t(name, ok, got) values ('clients cannot reach licenses', not has_table_privilege('authenticated', 'public.server_licenses', 'select,insert,update,delete') and not has_table_privilege('anon', 'public.server_licenses', 'select,insert,update,delete'), '');
  insert into t(name, ok, got) values ('clients cannot change plans', not has_table_privilege('authenticated', 'public.membership_plans', 'insert,update,delete') and not has_table_privilege('anon', 'public.membership_plans', 'insert,update,delete') and has_table_privilege('anon', 'public.membership_plans', 'select'), '');
  insert into t(name, ok, got) values ('rls on for all three tables', (select count(*) = 3 and bool_and(relrowsecurity) from pg_class where oid in ('public.servers'::regclass, 'public.server_licenses'::regclass, 'public.membership_plans'::regclass)), '');
  insert into t(name, ok, got) values ('licenses have no read rule', (select count(*) from pg_policies where schemaname = 'public' and tablename = 'server_licenses') = 0, '');
  insert into t(name, ok, got) values ('functions are server-only',
    not has_function_privilege('authenticated', f_create, 'execute') and not has_function_privilege('anon', f_create, 'execute') and has_function_privilege('service_role', f_create, 'execute')
    and not has_function_privilege('authenticated', f_rotate, 'execute') and not has_function_privilege('anon', f_rotate, 'execute') and has_function_privilege('service_role', f_rotate, 'execute')
    and not exists (select 1 from pg_proc p, aclexplode(p.proacl) x where p.oid in (f_create::regprocedure, f_rotate::regprocedure) and x.grantee = 0), '');
  insert into t(name, ok, got) values ('definer with empty search_path', (select bool_and(prosecdef and proconfig = array['search_path=""']) from pg_proc where oid in (f_create::regprocedure, f_rotate::regprocedure)), '');
  insert into t(name, ok, got) values ('existing launcher functions untouched', (select count(*) = 7 from pg_proc where pronamespace = 'public'::regnamespace and proname in ('sixm_pair', 'sixm_reconnect', 'sixm_turn_gate', 'sixm_windows_update', 'sixm_friends', 'sixm_admin_issue', 'sixm_admin_redeem')), '');
  insert into t(name, ok, got) values ('profiles stay owner-only', (select count(*) = 1 and bool_and(cmd = 'SELECT') from pg_policies where schemaname = 'public' and tablename = 'profiles'), '');

  select 'pass=' || count(*) filter (where coalesce(t.ok, false)) || ' fail=' || count(*) filter (where not coalesce(t.ok, false)) || ' FAILED: ' || coalesce(string_agg(t.name || ' => ' || coalesce(t.got, ''), ' | ' order by t.id) filter (where not coalesce(t.ok, false)), 'none') into res from t;
  raise exception 'SERVERS_SELFTEST %', res;
end;
$t$;
