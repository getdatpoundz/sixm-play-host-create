-- Rollback-only self-test for public.sixm_pair. It always ends with an exception that carries
-- the results, so nothing it writes is kept. Run it as a migration; it must fail with SIXM_SELFTEST.
do $t$
#variable_conflict use_column
declare
  u uuid[]; h uuid; g uuid; x uuid; r jsonb; r2 jsonb; v_code text; i int; n int; v_ok boolean; res text;
  v_offer text := 'SIXM1-' || repeat('a', 100);
  v_ans text := 'SIXM1-answer_-9';
begin
  create temp table t (id serial, name text, ok boolean, got text) on commit drop;
  select array_agg(id) into u from (select id from auth.users where email_confirmed_at is not null and deleted_at is null and (banned_until is null or banned_until <= now()) order by created_at limit 3) s;
  h := u[1]; g := u[2]; x := u[3];
  insert into t(name, ok, got) values ('three confirmed fixtures', h is not null and g is not null and x is not null and h<>g and g<>x, '');

  perform set_config('request.jwt.claims', jsonb_build_object('sub', gen_random_uuid())::text, true);
  r := public.sixm_pair('create', '', v_offer);
  insert into t(name, ok, got) values ('unknown account unavailable', r = '{"state":"unavailable"}', r::text);

  perform set_config('request.jwt.claims', jsonb_build_object('sub', h)::text, true);
  r := public.sixm_pair('create', '', 'nope');
  insert into t(name, ok, got) values ('create bad payload invalid', r = '{"state":"invalid"}', r::text);
  r := public.sixm_pair('create', '', 'SIXM1-ab cd');
  insert into t(name, ok, got) values ('create payload with space invalid', r = '{"state":"invalid"}', r::text);
  r := public.sixm_pair('create', 'ABCDEFGH', v_offer);
  insert into t(name, ok, got) values ('create with code invalid', r = '{"state":"invalid"}', r::text);
  r := public.sixm_pair('create', '', 'SIXM1-' || repeat('Z', 16379));
  insert into t(name, ok, got) values ('create 16385 chars invalid', r = '{"state":"invalid"}', r::text);
  r := public.sixm_pair('create', '', 'SIXM1-' || repeat('Z', 16378));
  insert into t(name, ok, got) values ('create 16384 chars created', r->>'state' = 'created', r->>'state');
  delete from sixm_private.pair_rate;
  r := public.sixm_pair('bogus', '', '');
  insert into t(name, ok, got) values ('unknown action invalid', r = '{"state":"invalid"}', r::text);
  r := public.sixm_pair(null, null, null);
  insert into t(name, ok, got) values ('null args invalid', r = '{"state":"invalid"}', r::text);

  r := public.sixm_pair('create', '', v_offer);
  v_code := r->>'code';
  insert into t(name, ok, got) values ('create returns code', r->>'state' = 'created' and v_code ~ '^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$' and (select count(*) from jsonb_object_keys(r)) = 2, r->>'state');
  select count(*) into n from sixm_private.pair_invites where host_id = h;
  insert into t(name, ok, got) values ('single live invite per host', n = 1, n::text);
  insert into t(name, ok, got) values ('expires 5 minutes after creation', (select expires_at - created_at = interval '5 minutes' from sixm_private.pair_invites where host_id = h), '');
  r := public.sixm_pair('guest', v_code, '');
  insert into t(name, ok, got) values ('host cannot be own guest', r = '{"state":"invalid"}', r::text);
  r := public.sixm_pair('poll', v_code, '');
  insert into t(name, ok, got) values ('host poll waiting', r = '{"state":"waiting"}', r::text);

  perform set_config('request.jwt.claims', jsonb_build_object('sub', g)::text, true);
  r := public.sixm_pair('poll', v_code, '');
  insert into t(name, ok, got) values ('non-host poll invalid', r = '{"state":"invalid"}', r::text);
  r := public.sixm_pair('close', v_code, '');
  select count(*) into n from sixm_private.pair_invites where host_id = h;
  insert into t(name, ok, got) values ('non-host close is a no-op', r = '{"state":"closed"}' and n = 1, r::text);
  r := public.sixm_pair('reply', v_code, v_ans);
  insert into t(name, ok, got) values ('reply before reserving invalid', r = '{"state":"invalid"}', r::text);
  r := public.sixm_pair('guest', lower(v_code), '');
  insert into t(name, ok, got) values ('lowercase code invalid', r = '{"state":"invalid"}', r::text);
  r := public.sixm_pair('guest', v_code, '');
  insert into t(name, ok, got) values ('first guest gets offer', r = jsonb_build_object('state', 'offer', 'payload', v_offer), r->>'state');
  r := public.sixm_pair('guest', v_code, '');
  insert into t(name, ok, got) values ('same guest can re-read offer', r = jsonb_build_object('state', 'offer', 'payload', v_offer), r->>'state');

  perform set_config('request.jwt.claims', jsonb_build_object('sub', x)::text, true);
  r := public.sixm_pair('guest', v_code, '');
  insert into t(name, ok, got) values ('extra guest invalid', r = '{"state":"invalid"}', r::text);
  r := public.sixm_pair('reply', v_code, v_ans);
  insert into t(name, ok, got) values ('other account reply invalid', r = '{"state":"invalid"}', r::text);

  perform set_config('request.jwt.claims', jsonb_build_object('sub', g)::text, true);
  r := public.sixm_pair('reply', v_code, 'bad');
  insert into t(name, ok, got) values ('reply bad payload invalid', r = '{"state":"invalid"}', r::text);
  r := public.sixm_pair('reply', v_code, v_ans);
  insert into t(name, ok, got) values ('guest reply sent', r = '{"state":"sent"}', r::text);
  insert into t(name, ok, got) values ('offer cleared after reply', (select offer is null and answer = v_ans from sixm_private.pair_invites where host_id = h), '');
  r := public.sixm_pair('reply', v_code, v_ans);
  insert into t(name, ok, got) values ('second reply invalid', r = '{"state":"invalid"}', r::text);
  r := public.sixm_pair('guest', v_code, '');
  insert into t(name, ok, got) values ('used code invalid for guest', r = '{"state":"invalid"}', r::text);

  perform set_config('request.jwt.claims', jsonb_build_object('sub', x)::text, true);
  r := public.sixm_pair('poll', v_code, '');
  insert into t(name, ok, got) values ('other account cannot poll answer', r = '{"state":"invalid"}', r::text);

  perform set_config('request.jwt.claims', jsonb_build_object('sub', h)::text, true);
  r := public.sixm_pair('poll', v_code, '');
  insert into t(name, ok, got) values ('host poll gets answer', r = jsonb_build_object('state', 'answer', 'payload', v_ans), r->>'state');
  select count(*) into n from sixm_private.pair_invites;
  r2 := public.sixm_pair('poll', v_code, '');
  insert into t(name, ok, got) values ('row deleted on consumption', n = 0 and r2 = '{"state":"invalid"}', n::text || r2::text);

  r := public.sixm_pair('create', '', v_offer); v_code := r->>'code';
  r := public.sixm_pair('close', v_code, '');
  select count(*) into n from sixm_private.pair_invites;
  insert into t(name, ok, got) values ('host close deletes invite', r = '{"state":"closed"}' and n = 0, r::text || n::text);
  r := public.sixm_pair('close', 'ZZZZZZZZ', '');
  insert into t(name, ok, got) values ('close unknown code still closed', r = '{"state":"closed"}', r::text);

  delete from sixm_private.pair_rate;
  r := public.sixm_pair('create', '', v_offer); v_code := r->>'code';
  update sixm_private.pair_invites set created_at = created_at - interval '5 minutes', expires_at = expires_at - interval '5 minutes' where host_id = h;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', g)::text, true);
  r := public.sixm_pair('guest', v_code, '');
  select count(*) into n from sixm_private.pair_invites;
  insert into t(name, ok, got) values ('expired code invalid and purged on call', r = '{"state":"invalid"}' and n = 0, r::text || n::text);
  perform set_config('request.jwt.claims', jsonb_build_object('sub', h)::text, true);
  r := public.sixm_pair('create', '', v_offer); v_code := r->>'code';
  perform set_config('request.jwt.claims', jsonb_build_object('sub', g)::text, true);
  r := public.sixm_pair('guest', v_code, '');
  update sixm_private.pair_invites set created_at = created_at - interval '5 minutes', expires_at = expires_at - interval '5 minutes' where host_id = h;
  r := public.sixm_pair('reply', v_code, v_ans);
  insert into t(name, ok, got) values ('reply after expiry invalid', r = '{"state":"invalid"}', r::text);
  perform set_config('request.jwt.claims', jsonb_build_object('sub', h)::text, true);
  r := public.sixm_pair('poll', v_code, '');
  insert into t(name, ok, got) values ('poll after expiry invalid', r = '{"state":"invalid"}', r::text);

  delete from sixm_private.pair_rate; delete from sixm_private.pair_invites;
  v_ok := true;
  for i in 1..5 loop r := public.sixm_pair('create', '', v_offer); v_ok := v_ok and r->>'state' = 'created'; end loop;
  v_code := r->>'code';
  r := public.sixm_pair('create', '', v_offer);
  select count(*) into n from sixm_private.pair_invites where host_id = h;
  insert into t(name, ok, got) values ('5 creations ok, 6th limited, one live invite', v_ok and r = '{"state":"limited"}' and n = 1, r::text || n::text);
  v_ok := true;
  for i in 1..45 loop r := public.sixm_pair('poll', v_code, ''); v_ok := v_ok and r = '{"state":"waiting"}'; end loop;
  r := public.sixm_pair('poll', v_code, '');
  insert into t(name, ok, got) values ('45 polls ok, 46th limited', v_ok and r = '{"state":"limited"}', r::text);

  perform set_config('request.jwt.claims', jsonb_build_object('sub', g)::text, true);
  v_ok := true;
  for i in 1..10 loop r := public.sixm_pair('guest', 'ZZZZZZZZ', ''); v_ok := v_ok and r = '{"state":"invalid"}'; end loop;
  r := public.sixm_pair('guest', v_code, '');
  insert into t(name, ok, got) values ('10 guest attempts, 11th limited even with real code', v_ok and r = '{"state":"limited"}', r::text);
  insert into t(name, ok, got) values ('limited guest did not reserve', (select guest_id is null from sixm_private.pair_invites where host_id = h), '');

  perform set_config('request.jwt.claims', jsonb_build_object('sub', x)::text, true);
  v_ok := true;
  for i in 1..10 loop r := public.sixm_pair('poll', v_code, ''); v_ok := v_ok and r = '{"state":"invalid"}'; end loop;
  r := public.sixm_pair('poll', v_code, '');
  insert into t(name, ok, got) values ('10 invalid polls, 11th limited', v_ok and r = '{"state":"limited"}', r::text);

  update sixm_private.pair_rate set window_start = window_start - interval '10 minutes';
  update sixm_private.pair_invites set created_at = created_at - interval '6 minutes', expires_at = expires_at - interval '6 minutes';
  perform sixm_private.pair_purge();
  insert into t(name, ok, got) values ('purge removes expired invites and old counters', (select count(*) from sixm_private.pair_invites) = 0 and (select count(*) from sixm_private.pair_rate) = 0, '');

  insert into t(name, ok, got) values ('one sixm_pair, no overloads', (select count(*) from pg_proc where proname = 'sixm_pair') = 1, '');
  insert into t(name, ok, got) values ('definer with empty search_path', (select prosecdef and proconfig = array['search_path=""'] from pg_proc where proname = 'sixm_pair'), (select proconfig::text from pg_proc where proname = 'sixm_pair'));
  insert into t(name, ok, got) values ('execute: authenticated only', has_function_privilege('authenticated', 'public.sixm_pair(text,text,text)', 'execute') and not has_function_privilege('anon', 'public.sixm_pair(text,text,text)', 'execute') and not has_function_privilege('service_role', 'public.sixm_pair(text,text,text)', 'execute'), (select proacl::text from pg_proc where proname = 'sixm_pair'));
  insert into t(name, ok, got) values ('no schema or table access for anon/authenticated', not has_schema_privilege('anon', 'sixm_private', 'usage') and not has_schema_privilege('authenticated', 'sixm_private', 'usage') and not has_table_privilege('anon', 'sixm_private.pair_invites', 'select,insert,update,delete') and not has_table_privilege('authenticated', 'sixm_private.pair_invites', 'select,insert,update,delete') and not has_table_privilege('authenticated', 'sixm_private.pair_rate', 'select,insert,update,delete') and not has_table_privilege('anon', 'sixm_private.pair_rate', 'select,insert,update,delete'), '');
  insert into t(name, ok, got) values ('rls on, no policies', (select bool_and(relrowsecurity) from pg_class where relnamespace = 'sixm_private'::regnamespace and relkind = 'r') and (select count(*) from pg_policies where schemaname = 'sixm_private') = 0, '');
  insert into t(name, ok, got) values ('private helpers not callable', not has_function_privilege('authenticated', 'sixm_private.pair_hit(uuid,text,integer)', 'execute') and not has_function_privilege('anon', 'sixm_private.pair_purge()', 'execute'), '');

  select 'pass=' || count(*) filter (where coalesce(t.ok, false)) || ' fail=' || count(*) filter (where not coalesce(t.ok, false)) || ' FAILED: ' || coalesce(string_agg(t.name || ' => ' || coalesce(t.got, ''), ' | ' order by t.id) filter (where not coalesce(t.ok, false)), 'none') into res from t;
  raise exception 'SIXM_SELFTEST %', res;
end;
$t$;
