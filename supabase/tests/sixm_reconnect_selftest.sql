-- Rollback-only self-test for public.sixm_reconnect, its trigger and the TURN gate. Synthetic account
-- ids only; it never reads or writes real accounts. It always ends with an exception that carries the
-- results, so nothing it writes is kept. Run it as a migration; it must fail with SIXM_RECONNECT_SELFTEST.
do $t$
#variable_conflict use_column
declare
  h uuid := gen_random_uuid(); g uuid := gen_random_uuid(); x uuid := gen_random_uuid();
  r jsonb; r2 jsonb; n int; i int; v_ok boolean; res text; sid text; sid2 text;
  v_offer text := 'SIXM1-' || repeat('a', 100);
  v_ans text := 'SIXM1-answer_-9';
  o1 text := 'SIXM1-offer-one'; o2 text := 'SIXM1-offer-two'; a1 text := 'SIXM1-ans-one'; a2 text := 'SIXM1-ans-two';
  c_inv constant jsonb := '{"state":"invalid"}'; c_sent constant jsonb := '{"state":"sent"}'; c_wait constant jsonb := '{"state":"waiting"}';
begin
  create temp table t (id serial, name text, ok boolean, got text) on commit drop;

  -- wrappers refuse callers without a real active account
  r := public.sixm_reconnect(repeat('a', 64), 'poll', 0, '');
  insert into t(name, ok, got) values ('no session user: unavailable', r = '{"state":"unavailable"}', r::text);
  r := public.sixm_turn_gate();
  insert into t(name, ok, got) values ('turn gate, no user: unavailable', r = '{"state":"unavailable"}', r::text);
  perform set_config('request.jwt.claims', jsonb_build_object('sub', h)::text, true);
  r := public.sixm_reconnect(repeat('a', 64), 'poll', 0, '');
  insert into t(name, ok, got) values ('unknown account: unavailable', r = '{"state":"unavailable"}', r::text);
  r := public.sixm_turn_gate();
  insert into t(name, ok, got) values ('turn gate, unknown account: unavailable', r = '{"state":"unavailable"}', r::text);
  insert into t(name, ok, got) values ('synthetic id is not an active account', not sixm_private.account_active(h), '');

  -- trigger
  insert into sixm_private.pair_invites (code, host_id, offer, created_at, expires_at) values ('ZZZZ2222', h, v_offer, now(), now() + interval '5 minutes');
  update sixm_private.pair_invites set guest_id = g where code = 'ZZZZ2222';
  select count(*) into n from sixm_private.reconnect_sessions where host_id = h;
  insert into t(name, ok, got) values ('reserving a guest creates no session', n = 0, n::text);
  update sixm_private.pair_invites set answer = v_ans, offer = null where code = 'ZZZZ2222';
  sid := encode(sha256(convert_to(v_offer || ':' || v_ans, 'UTF8')), 'hex');
  select count(*) into n from sixm_private.reconnect_sessions where host_id = h;
  insert into t(name, ok, got) values ('answer creates one session', n = 1, n::text);
  insert into t(name, ok, got) values ('session id is sha256 hex of offer:answer', sid ~ '^[0-9a-f]{64}$' and exists (select 1 from sixm_private.reconnect_sessions where session_id = sid and host_id = h and guest_id = g), '');
  insert into t(name, ok, got) values ('no offer or answer retained, round 0, 3 hours', (select offer is null and answer is null and round = 0 and expires_at - created_at = interval '3 hours' from sixm_private.reconnect_sessions where session_id = sid), '');
  insert into t(name, ok, got) values ('invite keeps its answer', (select answer = v_ans and offer is null from sixm_private.pair_invites where code = 'ZZZZ2222'), '');
  delete from sixm_private.pair_invites where code = 'ZZZZ2222';
  insert into sixm_private.pair_invites (code, host_id, guest_id, offer, created_at, expires_at) values ('ZZZZ3333', h, g, v_offer, now(), now() + interval '5 minutes');
  update sixm_private.pair_invites set answer = v_ans, offer = null where code = 'ZZZZ3333';
  select count(*) into n from sixm_private.reconnect_sessions where host_id = h;
  insert into t(name, ok, got) values ('duplicate session id does not break the invitation', n = 1 and (select answer = v_ans from sixm_private.pair_invites where code = 'ZZZZ3333'), n::text);
  delete from sixm_private.pair_invites where code = 'ZZZZ3333';

  -- bad input
  r := sixm_private.reconnect_core(h, upper(sid), 'poll', 0, '');
  insert into t(name, ok, got) values ('uppercase session invalid', r = c_inv, r::text);
  r := sixm_private.reconnect_core(h, left(sid, 63), 'poll', 0, '');
  insert into t(name, ok, got) values ('63 char session invalid', r = c_inv, r::text);
  r := sixm_private.reconnect_core(h, null, null, null, null);
  insert into t(name, ok, got) values ('null args invalid', r = c_inv, r::text);
  r := sixm_private.reconnect_core(h, sid, 'bogus', 0, '');
  insert into t(name, ok, got) values ('unknown action invalid', r = c_inv, r::text);
  r := sixm_private.reconnect_core(h, sid, 'poll', -1, '');
  insert into t(name, ok, got) values ('poll negative round invalid', r = c_inv, r::text);
  r := sixm_private.reconnect_core(h, sid, 'poll', 0, 'x');
  insert into t(name, ok, got) values ('poll with payload invalid', r = c_inv, r::text);
  r := sixm_private.reconnect_core(h, sid, 'offer', 0, o1);
  insert into t(name, ok, got) values ('offer round 0 invalid', r = c_inv, r::text);
  r := sixm_private.reconnect_core(h, sid, 'offer', 10001, o1);
  insert into t(name, ok, got) values ('offer round 10001 invalid', r = c_inv, r::text);
  r := sixm_private.reconnect_core(h, sid, 'offer', 1, 'nope');
  insert into t(name, ok, got) values ('offer bad payload invalid', r = c_inv, r::text);
  r := sixm_private.reconnect_core(h, sid, 'offer', 1, 'SIXM1-' || repeat('Z', 16379));
  insert into t(name, ok, got) values ('offer 16385 chars invalid', r = c_inv, r::text);
  r := sixm_private.reconnect_core(h, repeat('0', 64), 'poll', 0, '');
  insert into t(name, ok, got) values ('unknown session invalid', r = c_inv, r::text);
  delete from sixm_private.session_rate where user_id in (h, g, x);

  -- roles and isolation
  r := sixm_private.reconnect_core(h, sid, 'poll', 0, ''); r2 := sixm_private.reconnect_core(g, sid, 'poll', 0, '');
  insert into t(name, ok, got) values ('both members poll waiting at start', r = c_wait and r2 = c_wait, r::text || r2::text);
  r := sixm_private.reconnect_core(g, sid, 'offer', 1, o1);
  insert into t(name, ok, got) values ('guest cannot post offer', r = c_inv, r::text);
  r := sixm_private.reconnect_core(g, sid, 'answer', 1, a1);
  insert into t(name, ok, got) values ('answer before any offer invalid', r = c_inv, r::text);
  r := sixm_private.reconnect_core(h, sid, 'offer', 1, o1);
  insert into t(name, ok, got) values ('host offer round 1 sent', r = c_sent, r::text);
  r := sixm_private.reconnect_core(h, sid, 'offer', 1, o1);
  insert into t(name, ok, got) values ('same offer again sent (idempotent)', r = c_sent, r::text);
  r := sixm_private.reconnect_core(h, sid, 'offer', 1, o2);
  insert into t(name, ok, got) values ('different offer same round invalid', r = c_inv and (select offer = o1 from sixm_private.reconnect_sessions where session_id = sid), r::text);
  r := sixm_private.reconnect_core(h, sid, 'answer', 1, a1);
  insert into t(name, ok, got) values ('host cannot post answer', r = c_inv, r::text);
  v_ok := true;
  foreach res in array array['poll', 'offer', 'answer', 'close'] loop
    r := sixm_private.reconnect_core(x, sid, res, case when res = 'offer' then 2 else 1 end, case when res in ('offer', 'answer') then a2 else '' end);
    v_ok := v_ok and r = c_inv;
  end loop;
  insert into t(name, ok, got) values ('outsider: poll, offer, answer, close all invalid, session untouched', v_ok and (select round = 1 and offer = o1 and answer is null from sixm_private.reconnect_sessions where session_id = sid), r::text);
  r := sixm_private.reconnect_core(g, sid, 'poll', 0, ''); r2 := sixm_private.reconnect_core(g, sid, 'poll', 0, '');
  insert into t(name, ok, got) values ('guest poll gets offer, repeatable', r = jsonb_build_object('state', 'offer', 'round', 1, 'payload', o1) and r = r2 and jsonb_typeof(r->'round') = 'number', r::text);
  r := sixm_private.reconnect_core(g, sid, 'poll', 1, '');
  insert into t(name, ok, got) values ('guest poll at current round waiting', r = c_wait, r::text);
  r := sixm_private.reconnect_core(h, sid, 'poll', 1, '');
  insert into t(name, ok, got) values ('host poll before answer waiting', r = c_wait, r::text);
  r := sixm_private.reconnect_core(g, sid, 'answer', 2, a1);
  insert into t(name, ok, got) values ('answer for wrong round invalid', r = c_inv, r::text);
  r := sixm_private.reconnect_core(g, sid, 'answer', 1, a1);
  insert into t(name, ok, got) values ('guest answer sent', r = c_sent, r::text);
  r := sixm_private.reconnect_core(g, sid, 'answer', 1, a1);
  insert into t(name, ok, got) values ('same answer again sent (idempotent)', r = c_sent, r::text);
  r := sixm_private.reconnect_core(g, sid, 'answer', 1, a2);
  insert into t(name, ok, got) values ('different answer same round invalid', r = c_inv and (select answer = a1 from sixm_private.reconnect_sessions where session_id = sid), r::text);
  r := sixm_private.reconnect_core(h, sid, 'poll', 1, ''); r2 := sixm_private.reconnect_core(h, sid, 'poll', 1, '');
  insert into t(name, ok, got) values ('host poll gets answer, repeatable', r = jsonb_build_object('state', 'answer', 'round', 1, 'payload', a1) and r = r2, r::text);
  r := sixm_private.reconnect_core(h, sid, 'poll', 0, ''); r2 := sixm_private.reconnect_core(h, sid, 'poll', 2, '');
  insert into t(name, ok, got) values ('host poll other rounds waiting', r = c_wait and r2 = c_wait, r::text || r2::text);
  r := sixm_private.reconnect_core(g, sid, 'poll', 1, '');
  insert into t(name, ok, got) values ('guest never receives the answer', r = c_wait, r::text);
  insert into t(name, ok, got) values ('results carry only state, round, payload', (select bool_and(k in ('state', 'round', 'payload')) from jsonb_object_keys(r2 || sixm_private.reconnect_core(h, sid, 'poll', 1, '')) k), '');

  -- rounds
  r := sixm_private.reconnect_core(h, sid, 'offer', 5, o2);
  insert into t(name, ok, got) values ('offer with gap (round 5) sent, old answer cleared', r = c_sent and (select round = 5 and answer is null and answer_at is null from sixm_private.reconnect_sessions where session_id = sid), r::text);
  r := sixm_private.reconnect_core(h, sid, 'offer', 3, o1);
  insert into t(name, ok, got) values ('lower round invalid', r = c_inv, r::text);
  r := sixm_private.reconnect_core(g, sid, 'answer', 1, a1);
  insert into t(name, ok, got) values ('answer for old round invalid', r = c_inv, r::text);
  r := sixm_private.reconnect_core(g, sid, 'poll', 1, '');
  insert into t(name, ok, got) values ('guest poll gets latest offer', r = jsonb_build_object('state', 'offer', 'round', 5, 'payload', o2), r::text);
  r := sixm_private.reconnect_core(h, sid, 'poll', 5, '');
  insert into t(name, ok, got) values ('host poll new round waiting', r = c_wait, r::text);

  -- 60 second hold
  update sixm_private.reconnect_sessions set offer_at = offer_at - interval '61 seconds' where session_id = sid;
  insert into t(name, ok, got) values ('expired offer not readable inline', (select not (offer_at > now() - interval '60 seconds') from sixm_private.reconnect_sessions where session_id = sid), '');
  r := sixm_private.reconnect_core(g, sid, 'poll', 0, '');
  insert into t(name, ok, got) values ('offer older than 60s: guest poll waiting', r = c_wait, r::text);
  insert into t(name, ok, got) values ('offer older than 60s is cleared', (select offer is null and offer_at is null and round = 5 from sixm_private.reconnect_sessions where session_id = sid), '');
  r := sixm_private.reconnect_core(g, sid, 'answer', 5, a2);
  insert into t(name, ok, got) values ('answer after offer expiry invalid', r = c_inv, r::text);
  r := sixm_private.reconnect_core(h, sid, 'offer', 5, o2);
  insert into t(name, ok, got) values ('re-post of expired round invalid', r = c_inv, r::text);
  r := sixm_private.reconnect_core(h, sid, 'offer', 6, o1); r2 := sixm_private.reconnect_core(g, sid, 'answer', 6, a2);
  insert into t(name, ok, got) values ('next round works after expiry', r = c_sent and r2 = c_sent, r::text || r2::text);
  update sixm_private.reconnect_sessions set answer_at = answer_at - interval '61 seconds' where session_id = sid;
  r := sixm_private.reconnect_core(h, sid, 'poll', 6, '');
  insert into t(name, ok, got) values ('answer older than 60s: host poll waiting and cleared', r = c_wait and (select answer is null and offer = o1 from sixm_private.reconnect_sessions where session_id = sid), r::text);

  -- close
  r := sixm_private.reconnect_core(g, sid, 'close', 0, 'x');
  insert into t(name, ok, got) values ('close with payload invalid', r = c_inv, r::text);
  r := sixm_private.reconnect_core(g, sid, 'close', 0, ''); select count(*) into n from sixm_private.reconnect_sessions where session_id = sid;
  r2 := sixm_private.reconnect_core(h, sid, 'poll', 0, '');
  insert into t(name, ok, got) values ('guest close deletes the session', r = '{"state":"closed"}' and n = 0 and r2 = c_inv, r::text || n::text || r2::text);
  sid2 := repeat('ab', 32);
  insert into sixm_private.reconnect_sessions (session_id, host_id, guest_id, created_at, expires_at) values (sid2, h, g, now(), now() + interval '3 hours');
  r := sixm_private.reconnect_core(h, sid2, 'close', 0, ''); r2 := sixm_private.reconnect_core(h, sid2, 'close', 0, '');
  insert into t(name, ok, got) values ('host close deletes, second close invalid', r = '{"state":"closed"}' and r2 = c_inv, r::text || r2::text);

  -- session lifetime
  insert into sixm_private.reconnect_sessions (session_id, host_id, guest_id, created_at, expires_at) values (sid2, h, g, now() - interval '3 hours', now());
  r := sixm_private.reconnect_core(h, sid2, 'offer', 1, o1); select count(*) into n from sixm_private.reconnect_sessions where session_id = sid2;
  insert into t(name, ok, got) values ('session past 3 hours invalid and purged on call', r = c_inv and n = 0, r::text || n::text);
  begin
    insert into sixm_private.reconnect_sessions (session_id, host_id, guest_id, created_at, expires_at) values (sid2, h, g, now(), now() + interval '3 hours 1 second');
    insert into t(name, ok, got) values ('lifetime over 3 hours rejected', false, 'inserted');
  exception when check_violation then
    insert into t(name, ok, got) values ('lifetime over 3 hours rejected', true, '');
  end;

  -- rate limits
  delete from sixm_private.session_rate where user_id in (h, g, x);
  insert into sixm_private.reconnect_sessions (session_id, host_id, guest_id, created_at, expires_at) values (sid2, h, g, now(), now() + interval '3 hours');
  v_ok := true;
  for i in 1..10 loop r := sixm_private.reconnect_core(h, sid2, 'offer', i, o1); v_ok := v_ok and r = c_sent; end loop;
  r := sixm_private.reconnect_core(h, sid2, 'offer', 11, o1);
  insert into t(name, ok, got) values ('10 offers ok, 11th limited and not stored', v_ok and r = '{"state":"limited"}' and (select round = 10 from sixm_private.reconnect_sessions where session_id = sid2), r::text);
  v_ok := true;
  for i in 1..75 loop r := sixm_private.reconnect_core(g, sid2, 'poll', 10, ''); v_ok := v_ok and r = c_wait; end loop;
  r := sixm_private.reconnect_core(g, sid2, 'poll', 10, ''); r2 := sixm_private.reconnect_core(g, sid2, 'close', 0, '');
  insert into t(name, ok, got) values ('75 requests ok, 76th limited for every action', v_ok and r = '{"state":"limited"}' and r2 = '{"state":"limited"}', r::text || r2::text);
  r := sixm_private.reconnect_core(x, sid2, 'poll', 0, '');
  insert into t(name, ok, got) values ('limits are per account', r = c_inv, r::text);

  delete from sixm_private.session_rate where user_id in (h, g, x);
  v_ok := true;
  for i in 1..6 loop r := sixm_private.turn_gate_core(h); v_ok := v_ok and r = '{"state":"ok"}'; end loop;
  r := sixm_private.turn_gate_core(h);
  insert into t(name, ok, got) values ('turn gate: 6 per account ok, 7th limited', v_ok and r = '{"state":"limited"}', r::text);
  update sixm_private.session_rate set hits = 120 where action = 'turn_global';
  r := sixm_private.turn_gate_core(g);
  insert into t(name, ok, got) values ('turn gate: global limit applies to other accounts', r = '{"state":"limited"}', r::text);

  update sixm_private.session_rate set window_start = window_start - interval '10 minutes' where user_id in (h, g, x, '00000000-0000-0000-0000-000000000000');
  perform sixm_private.reconnect_purge();
  insert into t(name, ok, got) values ('purge removes old counters', (select count(*) from sixm_private.session_rate where user_id in (h, g, x)) = 0, '');

  -- privileges
  insert into t(name, ok, got) values ('one sixm_reconnect and one sixm_pair, no overloads', (select count(*) from pg_proc where proname = 'sixm_reconnect') = 1 and (select count(*) from pg_proc where proname = 'sixm_pair') = 1, '');
  insert into t(name, ok, got) values ('definer with empty search_path', (select bool_and(prosecdef and proconfig = array['search_path=""']) from pg_proc where proname in ('sixm_reconnect', 'sixm_turn_gate')), '');
  insert into t(name, ok, got) values ('execute: authenticated only', has_function_privilege('authenticated', 'public.sixm_reconnect(text,text,integer,text)', 'execute') and not has_function_privilege('anon', 'public.sixm_reconnect(text,text,integer,text)', 'execute') and not has_function_privilege('service_role', 'public.sixm_reconnect(text,text,integer,text)', 'execute') and has_function_privilege('authenticated', 'public.sixm_turn_gate()', 'execute') and not has_function_privilege('anon', 'public.sixm_turn_gate()', 'execute'), '');
  insert into t(name, ok, got) values ('no schema or table access for anon/authenticated', not has_schema_privilege('anon', 'sixm_private', 'usage') and not has_schema_privilege('authenticated', 'sixm_private', 'usage') and not has_table_privilege('anon', 'sixm_private.reconnect_sessions', 'select,insert,update,delete') and not has_table_privilege('authenticated', 'sixm_private.reconnect_sessions', 'select,insert,update,delete') and not has_table_privilege('authenticated', 'sixm_private.session_rate', 'select,insert,update,delete') and not has_table_privilege('anon', 'sixm_private.session_rate', 'select,insert,update,delete'), '');
  insert into t(name, ok, got) values ('rls on, no policies', (select bool_and(relrowsecurity) from pg_class where relnamespace = 'sixm_private'::regnamespace and relkind = 'r') and (select count(*) from pg_policies where schemaname = 'sixm_private') = 0, '');
  insert into t(name, ok, got) values ('private helpers not callable', (select bool_and(not has_function_privilege('authenticated', p.oid, 'execute') and not has_function_privilege('anon', p.oid, 'execute')) from pg_proc p where p.pronamespace = 'sixm_private'::regnamespace), '');

  select 'pass=' || count(*) filter (where coalesce(t.ok, false)) || ' fail=' || count(*) filter (where not coalesce(t.ok, false)) || ' FAILED: ' || coalesce(string_agg(t.name || ' => ' || coalesce(t.got, ''), ' | ' order by t.id) filter (where not coalesce(t.ok, false)), 'none') into res from t;
  raise exception 'SIXM_RECONNECT_SELFTEST %', res;
end;
$t$;
