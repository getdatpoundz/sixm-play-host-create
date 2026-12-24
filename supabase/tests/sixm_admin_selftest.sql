-- Rollback-only self-test for public.sixm_admin_issue and public.sixm_admin_redeem. Synthetic account
-- ids only; it never reads or changes real accounts or roles and grants nobody admin. It always ends with
-- an exception that carries the results, so nothing it writes is kept. Run it as a migration; it must
-- fail with SIXM_ADMIN_SELFTEST ... fail=0.
do $t$
declare
  h uuid := gen_random_uuid(); g uuid := gen_random_uuid(); x uuid := gen_random_uuid();
  b1 text := encode(sha256('session-1:kick'), 'hex'); b2 text := encode(sha256('session-1:ban'), 'hex');
  k1 text; k2 text; st text; u uuid; ok boolean; n int; i int; res text;
  f_issue constant text := 'public.sixm_admin_issue(text)';
  f_redeem constant text := 'public.sixm_admin_redeem(text,text)';
begin
  create temp table t (id serial, name text, ok boolean, got text) on commit drop;

  -- issuing is refused for everyone who is not a signed-in admin
  begin perform public.sixm_admin_issue(b1); st := 'ok'; exception when others then st := sqlstate; end;
  insert into t(name, ok, got) values ('issue without a session: forbidden', st = '42501', st);
  perform set_config('request.jwt.claims', jsonb_build_object('sub', h, 'role', 'authenticated')::text, true);
  begin perform public.sixm_admin_issue(b1); st := 'ok'; exception when others then st := sqlstate; end;
  insert into t(name, ok, got) values ('issue as a non-admin account: forbidden', st = '42501', st);
  begin perform public.sixm_admin_issue('not-a-binding'); st := 'ok'; exception when others then st := sqlstate; end;
  insert into t(name, ok, got) values ('non-admin learns nothing about the binding format', st = '42501', st);
  insert into t(name, ok, got) values ('refused issuing stores nothing', (select count(*) from sixm_private.admin_tickets where issuer_id = h) = 0 and (select count(*) from sixm_private.admin_ticket_rate where user_id = h) = 0, '');
  insert into t(name, ok, got) values ('synthetic id is not an admin', not sixm_private.admin_holds_role(h) and not sixm_private.admin_holds_role(null), '');

  -- binding format
  for i in 1..6 loop
    begin
      perform sixm_private.admin_issue_core(h, (array[upper(b1), left(b1, 63), b1 || 'a', b1 || E'\n', repeat('g', 64), ''])[i]);
      st := 'ok';
    exception when others then st := sqlstate; end;
    insert into t(name, ok, got) values ('bad binding ' || i || ' rejected', st = '22023', st);
  end loop;
  begin perform sixm_private.admin_issue_core(h, null); st := 'ok'; exception when others then st := sqlstate; end;
  insert into t(name, ok, got) values ('null binding rejected', st = '22023', st);
  insert into t(name, ok, got) values ('rejected bindings store nothing', (select count(*) from sixm_private.admin_tickets where issuer_id = h) = 0, '');

  -- ticket shape and storage
  k1 := sixm_private.admin_issue_core(h, b1);
  k2 := sixm_private.admin_issue_core(h, b1);
  insert into t(name, ok, got) values ('ticket is 64 lowercase hex', k1 ~ '^[0-9a-f]{64}$' and k2 ~ '^[0-9a-f]{64}$', '');
  insert into t(name, ok, got) values ('tickets are unique', k1 <> k2, '');
  insert into t(name, ok, got) values ('only the digest is stored',
    (select count(*) from sixm_private.admin_tickets where ticket_hash = encode(sha256(convert_to(k1, 'UTF8')), 'hex') and binding = b1 and issuer_id = h) = 1
    and (select count(*) from sixm_private.admin_tickets a where a.ticket_hash in (k1, k2) or a.binding in (k1, k2)) = 0, '');
  insert into t(name, ok, got) values ('ticket lives 30 seconds', (select bool_and(expires_at - created_at = interval '30 seconds') from sixm_private.admin_tickets where issuer_id = h), '');

  -- consuming
  u := sixm_private.admin_ticket_consume(k1, b2);
  insert into t(name, ok, got) values ('wrong binding does not match', u is null, coalesce(u::text, ''));
  u := sixm_private.admin_ticket_consume(b1, k1);
  insert into t(name, ok, got) values ('swapped arguments do not match', u is null, coalesce(u::text, ''));
  u := sixm_private.admin_ticket_consume(upper(k1), b1);
  insert into t(name, ok, got) values ('uppercase ticket does not match', u is null, coalesce(u::text, ''));
  u := sixm_private.admin_ticket_consume(null, null);
  insert into t(name, ok, got) values ('null arguments do not match', u is null, coalesce(u::text, ''));
  insert into t(name, ok, got) values ('failed attempts leave the ticket', (select count(*) from sixm_private.admin_tickets where issuer_id = h) = 2, '');
  u := sixm_private.admin_ticket_consume(k1, b1);
  insert into t(name, ok, got) values ('exact match returns the issuer', u = h, coalesce(u::text, ''));
  u := sixm_private.admin_ticket_consume(k1, b1);
  insert into t(name, ok, got) values ('replay does not match', u is null, coalesce(u::text, ''));
  insert into t(name, ok, got) values ('consumed ticket is gone, the other stays', (select count(*) from sixm_private.admin_tickets where issuer_id = h) = 1, '');

  -- public redeem: issuer is rechecked, and a non-admin issuer yields false
  ok := public.sixm_admin_redeem(k2, b2);
  insert into t(name, ok, got) values ('redeem wrong binding: false', ok is false, ok::text);
  ok := public.sixm_admin_redeem(k2, b1);
  insert into t(name, ok, got) values ('redeem for an issuer without admin: false', ok is false, ok::text);
  insert into t(name, ok, got) values ('that ticket was still consumed', (select count(*) from sixm_private.admin_tickets where issuer_id = h) = 0, '');
  ok := public.sixm_admin_redeem(k2, b1);
  insert into t(name, ok, got) values ('redeem replay: false', ok is false, ok::text);
  ok := public.sixm_admin_redeem(null, null);
  insert into t(name, ok, got) values ('redeem nulls: false', ok is false, ok::text);
  ok := public.sixm_admin_redeem('x', 'y');
  insert into t(name, ok, got) values ('redeem malformed: false', ok is false, ok::text);
  ok := public.sixm_admin_redeem(repeat('0', 64), b1);
  insert into t(name, ok, got) values ('redeem unknown ticket: false', ok is false, ok::text);
  perform set_config('request.jwt.claims', '', true);
  ok := public.sixm_admin_redeem(repeat('0', 64), b1);
  insert into t(name, ok, got) values ('redeem without a session answers false', ok is false, ok::text);

  -- expiry
  k1 := sixm_private.admin_issue_core(h, b1);
  update sixm_private.admin_tickets set created_at = created_at - interval '31 seconds', expires_at = expires_at - interval '31 seconds' where issuer_id = h;
  u := sixm_private.admin_ticket_consume(k1, b1);
  ok := public.sixm_admin_redeem(k1, b1);
  insert into t(name, ok, got) values ('expired ticket: no match, redeem false', u is null and ok is false, '');
  k2 := sixm_private.admin_issue_core(h, b2);
  insert into t(name, ok, got) values ('issuing removes expired tickets', (select count(*) from sixm_private.admin_tickets where issuer_id = h) = 1, '');

  -- bounded cleanup
  insert into sixm_private.admin_tickets (ticket_hash, binding, issuer_id, created_at, expires_at)
  select encode(sha256(convert_to('expired-' || s, 'UTF8')), 'hex'), b1, x, now() - interval '5 minutes', now() - interval '5 minutes' + interval '30 seconds' from generate_series(1, 250) s;
  perform sixm_private.admin_issue_core(g, b1);
  select count(*) into n from sixm_private.admin_tickets where issuer_id = x;
  insert into t(name, ok, got) values ('cleanup removes at most 200 per issue', n = 50, n::text);
  perform sixm_private.admin_issue_core(g, b1);
  select count(*) into n from sixm_private.admin_tickets where issuer_id = x;
  insert into t(name, ok, got) values ('next issue finishes the cleanup', n = 0, n::text);

  -- rate limit per issuer
  delete from sixm_private.admin_ticket_rate where user_id in (h, g, x);
  st := 'ok';
  for i in 1..20 loop
    begin perform sixm_private.admin_issue_core(h, b1); exception when others then st := sqlstate; end;
  end loop;
  insert into t(name, ok, got) values ('20 tickets in a minute allowed', st = 'ok', st);
  begin perform sixm_private.admin_issue_core(h, b1); st := 'ok'; exception when others then st := sqlstate; end;
  insert into t(name, ok, got) values ('21st ticket is rate limited', st = 'PT429', st);
  begin perform sixm_private.admin_issue_core(h, b1); st := 'ok'; exception when others then st := sqlstate; end;
  insert into t(name, ok, got) values ('still limited afterwards', st = 'PT429', st);
  begin perform sixm_private.admin_issue_core(g, b1); st := 'ok'; exception when others then st := sqlstate; end;
  insert into t(name, ok, got) values ('another issuer is unaffected', st = 'ok', st);

  -- installed objects and privileges
  insert into t(name, ok, got) values ('exact signatures and return types',
    (select count(*) from pg_proc where proname in ('sixm_admin_issue', 'sixm_admin_redeem')) = 2
    and pg_get_function_arguments(f_issue::regprocedure) = 'p_binding text' and (select prorettype = 'text'::regtype from pg_proc where oid = f_issue::regprocedure)
    and pg_get_function_arguments(f_redeem::regprocedure) = 'p_ticket text, p_binding text' and (select prorettype = 'boolean'::regtype from pg_proc where oid = f_redeem::regprocedure), '');
  insert into t(name, ok, got) values ('definer with empty search_path', (select bool_and(prosecdef and proconfig = array['search_path=""']) from pg_proc where proname in ('sixm_admin_issue', 'sixm_admin_redeem')), '');
  insert into t(name, ok, got) values ('issue: authenticated only',
    has_function_privilege('authenticated', f_issue, 'execute') and not has_function_privilege('anon', f_issue, 'execute') and not has_function_privilege('service_role', f_issue, 'execute')
    and not exists (select 1 from pg_proc p, aclexplode(p.proacl) a where p.oid = f_issue::regprocedure and a.grantee = 0), '');
  insert into t(name, ok, got) values ('redeem: anon and authenticated',
    has_function_privilege('authenticated', f_redeem, 'execute') and has_function_privilege('anon', f_redeem, 'execute') and not has_function_privilege('service_role', f_redeem, 'execute')
    and not exists (select 1 from pg_proc p, aclexplode(p.proacl) a where p.oid = f_redeem::regprocedure and a.grantee = 0), '');
  insert into t(name, ok, got) values ('no schema or table access for clients',
    not has_schema_privilege('anon', 'sixm_private', 'usage') and not has_schema_privilege('authenticated', 'sixm_private', 'usage')
    and (select count(*) = 6 and bool_and(not has_table_privilege(r.role, c.oid, 'select,insert,update,delete')) from pg_class c cross join (values ('anon'), ('authenticated'), ('service_role')) r(role)
         where c.relnamespace = 'sixm_private'::regnamespace and c.relname in ('admin_tickets', 'admin_ticket_rate')), '');
  insert into t(name, ok, got) values ('rls on, no policies in the private schema', (select bool_and(relrowsecurity) from pg_class where relnamespace = 'sixm_private'::regnamespace and relkind = 'r') and (select count(*) from pg_policies where schemaname = 'sixm_private') = 0, '');
  insert into t(name, ok, got) values ('private helpers not callable', (select count(*) = 3 and bool_and(not has_function_privilege('authenticated', p.oid, 'execute') and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('service_role', p.oid, 'execute')) from pg_proc p where p.pronamespace = 'sixm_private'::regnamespace and p.proname like 'admin\_%'), '');
  insert into t(name, ok, got) values ('roles table rules untouched',
    (select count(*) = 1 and bool_and(cmd = 'SELECT') from pg_policies where schemaname = 'public' and tablename = 'user_roles')
    and not has_table_privilege('authenticated', 'public.user_roles', 'insert,update,delete') and not has_table_privilege('anon', 'public.user_roles', 'select,insert,update,delete')
    and (select count(*) from pg_proc where proname = 'has_role' and pronamespace = 'public'::regnamespace) = 1,
    (select string_agg(policyname || ':' || cmd, ',') from pg_policies where schemaname = 'public' and tablename = 'user_roles'));
  insert into t(name, ok, got) values ('existing launcher functions untouched', (select count(*) = 5 from pg_proc where proname in ('sixm_pair', 'sixm_reconnect', 'sixm_turn_gate', 'sixm_windows_update', 'sixm_friends')), '');

  select 'pass=' || count(*) filter (where coalesce(t.ok, false)) || ' fail=' || count(*) filter (where not coalesce(t.ok, false)) || ' FAILED: ' || coalesce(string_agg(t.name || ' => ' || coalesce(t.got, ''), ' | ' order by t.id) filter (where not coalesce(t.ok, false)), 'none') into res from t;
  raise exception 'SIXM_ADMIN_SELFTEST %', res;
end;
$t$;
