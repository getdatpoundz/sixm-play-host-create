-- Rollback-only self-test for feature access and partner enquiries. Synthetic accounts and rows only.
-- Run it as a migration; it must fail with FEATURE_ACCESS_SELFTEST ... fail=0.
do $t$
declare
  adm uuid := gen_random_uuid(); mem uuid := gen_random_uuid(); tst uuid := gen_random_uuid();
  sfx text := substr(md5(random()::text || clock_timestamp()::text), 1, 10);
  scr uuid := gen_random_uuid(); own uuid := gen_random_uuid(); srv uuid := gen_random_uuid(); srv2 uuid := gen_random_uuid();
  va text := encode(sha256(convert_to('fa' || sfx, 'UTF8')), 'hex'); vb text := encode(sha256(convert_to('fb' || sfx, 'UTF8')), 'hex');
  ta text := encode(sha256(convert_to('ta' || sfx, 'UTF8')), 'hex'); tb text := encode(sha256(convert_to('tb' || sfx, 'UTF8')), 'hex');
  who text; uid uuid; f text; g text; n int; n2 int; n3 int; n4 int; b boolean; r jsonb; res text;
  ids constant text[] := array['marketplace', 'server_hosting', 'server_browser', 'documentation', 'developer_tools', 'public_download'];
begin
  create temp table t (id serial, name text, ok boolean, got text) on commit drop;
  insert into t(name, ok, got) select 'six features exist', count(*) = 6, count(*)::text from public.feature_access where feature = any (ids);
  update public.feature_access set is_public = false;
  insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at)
  select u, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', u::text || '@selftest.invalid', now() from unnest(array[adm, mem, tst]) u;
  insert into public.user_roles (user_id, role) values (adm, 'admin');
  insert into public.tester_access (user_id, status) values (tst, 'approved');
  insert into public.creators (user_id, display_name) values (mem, 'c' || sfx);
  insert into public.scripts (id, creator_id, slug, title, summary, description, category, status)
  values (scr, mem, 'fa-' || sfx, 'Fixture', 'Synthetic summary', 'Synthetic description', 'Utilities', 'approved');
  insert into public.servers (id, owner_id, slug, name, mode, seats, plan_id) values
    (srv, mem, 'fa-' || sfx, 'Fixture', 'rp', 16, 'starter'), (srv2, adm, 'fb-' || sfx, 'Fixture', 'rp', 16, 'starter');
  insert into public.server_licenses (server_id, verifier) values (srv, va), (srv2, vb);

  -- closed: every kind of reader, every feature
  foreach who in array array['visitor', 'member', 'tester', 'admin'] loop
    uid := case who when 'member' then mem when 'tester' then tst when 'admin' then adm end;
    perform set_config('request.jwt.claims', case when uid is null then '{"role":"anon"}' else jsonb_build_object('sub', uid, 'role', 'authenticated')::text end, true);
    if uid is null then set local role anon; else set local role authenticated; end if;
    select count(*) into n from unnest(ids) i where public.feature_allowed(i);
    select count(*) into n2 from public.scripts where id = scr;
    select count(*) into n3 from public.membership_plans;
    reset role;
    insert into t(name, ok, got) values (who || ' closed: features', n = case when who = 'admin' then 6 else 0 end, n::text);
    insert into t(name, ok, got) values (who || ' closed: script', n2 = case when who = 'admin' then 1 else 0 end, n2::text);
    insert into t(name, ok, got) values (who || ' closed: plans', (n3 > 0) = (who = 'admin'), n3::text);
  end loop;

  perform set_config('request.jwt.claims', jsonb_build_object('sub', mem, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*) into n from public.servers where id = srv;
  begin
    insert into storage.objects (bucket_id, name, owner_id) values ('script-files', mem::text || '/x.zip', mem::text);
    b := true;
  exception when others then b := false; end;
  reset role;
  insert into t(name, ok, got) values ('closed: owner cannot read their server', n = 0, n::text), ('closed: no script upload', not b, b::text);
  perform set_config('request.jwt.claims', jsonb_build_object('sub', tst, 'role', 'authenticated')::text, true);
  insert into t(name, ok, got) values ('approved tester keeps the private build', public.can_download_tester_build(), '');
  perform set_config('request.jwt.claims', '', true);

  r := public.server_agent_register(va, ta, '1', 1, array['status']);
  insert into t(name, ok, got) values ('closed: member server refused', r->>'error' = 'forbidden', r::text);
  r := public.server_agent_register(vb, tb, '1', 1, array['status']);
  insert into t(name, ok, got) values ('closed: admin server connects', (r->>'ok')::boolean and public.server_agent_session(tb) = srv2, r->>'error');

  -- who may switch
  insert into t(name, ok, got) values ('member cannot switch', public.feature_access_set(mem, '', 'marketplace', true) = 'forbidden', ''),
    ('nobody cannot switch', public.feature_access_set(null, '', 'marketplace', true) = 'forbidden', ''),
    ('unknown feature', public.feature_access_set(adm, '', 'nope', true) = 'unknown', ''),
    ('download needs a file', public.feature_access_set(adm, '', 'public_download', true) = 'no_file', '');

  -- opening one opens only that one
  foreach f in array ids loop
    continue when f = 'public_download';
    insert into t(name, ok, got) values (f || ' opens', public.feature_access_set(adm, 'a@selftest.invalid', f, true) = 'ok', '');
    perform set_config('request.jwt.claims', '{"role":"anon"}', true);
    set local role anon;
    select string_agg(i, ',') into g from unnest(ids) i where public.feature_allowed(i);
    select count(*) into n from public.scripts where id = scr;
    select count(*) into n2 from public.membership_plans;
    reset role;
    perform set_config('request.jwt.claims', '', true);
    insert into t(name, ok, got) values (f || ' opens alone', g = f and (n = 1) = (f = 'marketplace') and (n2 > 0) = (f = 'server_hosting'), g);
    if f = 'server_hosting' then
      r := public.server_agent_register(va, ta, '1', 1, array['status']);
      insert into t(name, ok, got) values ('open: member server connects', (r->>'ok')::boolean, r->>'error');
    end if;
    perform public.feature_access_set(adm, 'a@selftest.invalid', f, false);
  end loop;
  insert into t(name, ok, got) values ('closing again ends member sessions', public.server_agent_session(ta) is null, '');
  select count(*) into n from public.admin_actions where admin_id = adm and action in ('open_feature', 'close_feature');
  perform public.feature_access_set(adm, '', 'marketplace', false);
  select count(*) into n2 from public.admin_actions where admin_id = adm;
  insert into t(name, ok, got) values ('each change is logged once', n = 10 and n2 = 10, n || '/' || n2);
  insert into t(name, ok, got) values ('nothing deleted', (select count(*) from public.servers where id in (srv, srv2)) = 2 and (select count(*) from public.scripts where id = scr) = 1, '');

  -- privileges
  insert into t(name, ok, got) values
    ('clients cannot write switches', not has_table_privilege('authenticated', 'public.feature_access', 'insert,update,delete') and not has_table_privilege('anon', 'public.feature_access', 'insert,update,delete'), ''),
    ('who switched is private', not has_column_privilege('authenticated', 'public.feature_access', 'updated_by', 'select') and has_column_privilege('anon', 'public.feature_access', 'is_public', 'select'), ''),
    ('switch function is server-only', not has_function_privilege('authenticated', 'public.feature_access_set(uuid,text,text,boolean)', 'execute') and not has_function_privilege('anon', 'public.feature_allowed_for(uuid,text)', 'execute') and not has_function_privilege('authenticated', 'public.feature_allowed_for(uuid,text)', 'execute'), ''),
    ('partner enquiries are private', not has_table_privilege('authenticated', 'public.partner_inquiries', 'select,insert,update,delete') and not has_table_privilege('anon', 'public.partner_inquiries', 'select,insert,update,delete') and (select relrowsecurity from pg_class where oid = 'public.partner_inquiries'::regclass), '');

  select 'pass=' || count(*) filter (where coalesce(t.ok, false)) || ' fail=' || count(*) filter (where not coalesce(t.ok, false)) || ' FAILED: ' || coalesce(string_agg(t.name || ' => ' || coalesce(t.got, ''), ' | ' order by t.id) filter (where not coalesce(t.ok, false)), 'none') into res from t;
  raise exception 'FEATURE_ACCESS_SELFTEST %', res;
end;
$t$;
