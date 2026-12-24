-- Rollback-only self-test for public.sixm_friends, its private tables and the friend-picture storage rule.
-- Synthetic account ids, names and files only; it never reads or changes a real account, profile or file.
-- It always ends with an exception that carries the results, so nothing it writes is kept.
-- Run it as a migration; it must fail with SIXM_FRIENDS_SELFTEST ... fail=0.
do $t$
#variable_conflict use_column
declare
  a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); c uuid := gen_random_uuid(); d uuid := gen_random_uuid();
  e uuid := gen_random_uuid(); x uuid := gen_random_uuid(); q uuid := gen_random_uuid();
  ids uuid[];
  sfx text := substr(md5(random()::text || clock_timestamp()::text), 1, 10);
  na text; nb text; nc text; nd text; nx text; nq text;
  pa text; pb text; pb_old text; pc text;
  r jsonb; r2 jsonb; el jsonb; n int; i int; v_ok boolean; res text; o uuid;
  function_sig constant text := 'public.sixm_friends(text,text,uuid)';
begin
  ids := array[a, b, c, d, e, x, q];
  na := 'zA' || sfx; nb := 'zB' || sfx; nc := 'zC' || sfx; nd := 'zD' || sfx; nx := 'zX' || sfx; nq := 'zQ' || sfx;
  pa := a::text || '/' || gen_random_uuid()::text || '.webp';
  pb := b::text || '/' || gen_random_uuid()::text || '.webp';
  pb_old := b::text || '/' || gen_random_uuid()::text || '.webp';
  pc := c::text || '/' || gen_random_uuid()::text || '.webp';
  create temp table t (id serial, name text, ok boolean, got text) on commit drop;

  -- wrapper: only real, active, signed-in accounts
  r := public.sixm_friends('list', null, null);
  insert into t(name, ok, got) values ('no session user: unavailable', r = '{"ok":false,"error":"unavailable"}', r::text);
  perform set_config('request.jwt.claims', jsonb_build_object('sub', a, 'role', 'authenticated')::text, true);
  r := public.sixm_friends('list', null, null);
  insert into t(name, ok, got) values ('unknown account: unavailable', r = '{"ok":false,"error":"unavailable"}', r::text);
  set local role authenticated;
  r := public.sixm_friends('request', 'whoever', null);
  reset role;
  insert into t(name, ok, got) values ('as authenticated role, synthetic id: unavailable', r = '{"ok":false,"error":"unavailable"}', r::text);
  v_ok := false;
  begin
    set local role anon;
    perform public.sixm_friends('list', null, null);
  exception when insufficient_privilege then v_ok := true;
  end;
  reset role;
  insert into t(name, ok, got) values ('anon cannot execute sixm_friends', v_ok, '');
  v_ok := false;
  begin
    set local role authenticated;
    perform 1 from sixm_private.friendships limit 1;
  exception when insufficient_privilege then v_ok := true;
  end;
  reset role;
  insert into t(name, ok, got) values ('authenticated cannot read the private tables', v_ok, '');

  -- synthetic profiles: the account link is checked only at commit, and this never commits
  set constraints all deferred;
  insert into public.profiles (user_id, display_name, avatar_path) values
    (a, na, pa), (b, nb, pb), (c, nc, pc), (d, nd, null), (x, nx, null), (q, nq, null), (e, null, null);

  -- list and input rules
  r := sixm_private.friends_core(a, 'list', null, null);
  insert into t(name, ok, got) values ('empty list', r = '{"ok":true,"friends":[]}', r::text);
  r := sixm_private.friends_core(a, 'list', nb, null); r2 := sixm_private.friends_core(a, 'list', null, b);
  insert into t(name, ok, got) values ('list with arguments invalid', r = '{"ok":false,"error":"invalid"}' and r2 = r, r::text || r2::text);
  r := sixm_private.friends_core(a, null, null, null); r2 := sixm_private.friends_core(a, 'lookup', null, b);
  insert into t(name, ok, got) values ('null or unknown action invalid', r = '{"ok":false,"error":"invalid"}' and r2 = r, r::text || r2::text);
  r := sixm_private.friends_core(a, 'request', null, null);
  insert into t(name, ok, got) values ('request without name invalid', r = '{"ok":false,"error":"invalid"}', r::text);
  r := sixm_private.friends_core(a, 'request', nb, b);
  insert into t(name, ok, got) values ('request with a peer id invalid (no id lookups)', r = '{"ok":false,"error":"invalid"}', r::text);
  r := sixm_private.friends_core(a, 'request', null, b);
  insert into t(name, ok, got) values ('request by id only invalid', r = '{"ok":false,"error":"invalid"}', r::text);
  r := sixm_private.friends_core(a, 'request', 'ab', null); r2 := sixm_private.friends_core(a, 'request', 'bad name%', null);
  insert into t(name, ok, got) values ('malformed names invalid', r = '{"ok":false,"error":"invalid"}' and r2 = r, r::text || r2::text);
  delete from sixm_private.friend_rate where user_id = any(ids);
  r := sixm_private.friends_core(a, 'request', 'zN' || sfx, null);
  insert into t(name, ok, got) values ('unknown name: not_found', r = '{"ok":false,"error":"not_found"}', r::text);
  r := sixm_private.friends_core(a, 'request', left(nb, 5), null);
  insert into t(name, ok, got) values ('partial name does not match (no directory search)', r = '{"ok":false,"error":"not_found"}', r::text);
  r := sixm_private.friends_core(a, 'request', upper(na), null);
  insert into t(name, ok, got) values ('own name: self', r = '{"ok":false,"error":"self"}', r::text);
  r := sixm_private.friends_core(e, 'request', nb, null);
  insert into t(name, ok, got) values ('caller without a name: name_required', r = '{"ok":false,"error":"name_required"}', r::text);
  r := sixm_private.friends_core(a, 'accept', nb, b); r2 := sixm_private.friends_core(a, 'remove', null, null);
  insert into t(name, ok, got) values ('accept/remove with wrong arguments invalid', r = '{"ok":false,"error":"invalid"}' and r2 = r, r::text || r2::text);
  r := sixm_private.friends_core(a, 'remove', null, a);
  insert into t(name, ok, got) values ('action on yourself: self', r = '{"ok":false,"error":"self"}', r::text);
  r := sixm_private.friends_core(a, 'accept', null, gen_random_uuid());
  insert into t(name, ok, got) values ('arbitrary id reveals nothing: not_found', r = '{"ok":false,"error":"not_found"}', r::text);
  select count(*) into n from sixm_private.friendships where user_low = any(ids) or user_high = any(ids);
  insert into t(name, ok, got) values ('nothing stored by refused calls', n = 0, n::text);
  delete from sixm_private.friend_rate where user_id = any(ids);

  -- request: case-insensitive exact name, pending is private
  insert into sixm_private.friend_presence (user_id, seen_at) values (b, now()), (a, now()) on conflict (user_id) do update set seen_at = excluded.seen_at;
  r := sixm_private.friends_core(a, 'request', upper(nb), null);
  insert into t(name, ok, got) values ('request by name in another letter case: outgoing',
    r = jsonb_build_object('ok', true, 'friends', jsonb_build_array(jsonb_build_object('user_id', b, 'display_name', nb, 'avatar_path', null, 'status', 'outgoing', 'online', false))), r::text);
  r := sixm_private.friends_core(b, 'list', null, null);
  insert into t(name, ok, got) values ('recipient sees incoming, no picture, not online',
    r = jsonb_build_object('ok', true, 'friends', jsonb_build_array(jsonb_build_object('user_id', a, 'display_name', na, 'avatar_path', null, 'status', 'incoming', 'online', false))), r::text);
  el := r -> 'friends' -> 0;
  insert into t(name, ok, got) values ('entry has exactly the five agreed fields',
    (select array_agg(k order by k) from jsonb_object_keys(el) k) = array['avatar_path', 'display_name', 'online', 'status', 'user_id'], el::text);
  insert into t(name, ok, got) values ('pending: no picture access either way',
    not sixm_private.friend_avatar_core(a, pb) and not sixm_private.friend_avatar_core(b, pa), '');
  r := sixm_private.friends_core(a, 'request', nb, null); r2 := sixm_private.friends_core(b, 'request', na, null);
  insert into t(name, ok, got) values ('repeat or reverse request: pending, never auto-accepted',
    r = '{"ok":false,"error":"pending"}' and r2 = r and (select status = 'pending' and requested_by = a from sixm_private.friendships where user_low = least(a, b) and user_high = greatest(a, b)), r::text || r2::text);

  -- direction
  r := sixm_private.friends_core(a, 'accept', null, b);
  insert into t(name, ok, got) values ('sender cannot accept', r = '{"ok":false,"error":"not_found"}', r::text);
  r := sixm_private.friends_core(a, 'decline', null, b);
  insert into t(name, ok, got) values ('sender cannot decline', r = '{"ok":false,"error":"not_found"}', r::text);
  r := sixm_private.friends_core(b, 'cancel', null, a);
  insert into t(name, ok, got) values ('recipient cannot cancel', r = '{"ok":false,"error":"not_found"}', r::text);
  r := sixm_private.friends_core(a, 'remove', null, b); r2 := sixm_private.friends_core(b, 'remove', null, a);
  insert into t(name, ok, got) values ('pending cannot be removed as a friend', r = '{"ok":false,"error":"not_found"}' and r2 = r, r::text || r2::text);
  v_ok := true;
  foreach res in array array['accept', 'decline', 'cancel', 'remove'] loop
    r := sixm_private.friends_core(c, res, null, a); r2 := sixm_private.friends_core(c, res, null, b);
    v_ok := v_ok and r = '{"ok":false,"error":"not_found"}' and r2 = r;
  end loop;
  insert into t(name, ok, got) values ('a third account cannot act on the request', v_ok and (select count(*) = 1 from sixm_private.friendships where user_low = least(a, b) and user_high = greatest(a, b) and status = 'pending'), '');
  r := sixm_private.friends_core(c, 'list', null, null);
  insert into t(name, ok, got) values ('a third account sees nothing of it', r = '{"ok":true,"friends":[]}', r::text);

  -- accept
  r := sixm_private.friends_core(b, 'accept', null, a);
  insert into t(name, ok, got) values ('recipient accepts: friend with picture and online',
    r = jsonb_build_object('ok', true, 'friends', jsonb_build_array(jsonb_build_object('user_id', a, 'display_name', na, 'avatar_path', pa, 'status', 'friend', 'online', true))), r::text);
  r := sixm_private.friends_core(a, 'list', null, null);
  insert into t(name, ok, got) values ('sender now sees friend with picture and online',
    r = jsonb_build_object('ok', true, 'friends', jsonb_build_array(jsonb_build_object('user_id', b, 'display_name', nb, 'avatar_path', pb, 'status', 'friend', 'online', true))), r::text);
  insert into t(name, ok, got) values ('no email or time in the answer', r::text !~* 'email|seen|_at"|@', r::text);
  update sixm_private.friend_presence set seen_at = now() - interval '2 minutes 5 seconds' where user_id = b;
  r := sixm_private.friends_core(a, 'list', null, null);
  insert into t(name, ok, got) values ('friend not seen for 2 minutes: offline', (r -> 'friends' -> 0 ->> 'online') = 'false', r::text);
  r := sixm_private.friends_core(b, 'list', null, null); r2 := sixm_private.friends_core(a, 'list', null, null);
  insert into t(name, ok, got) values ('list is the presence pulse: online again', (r2 -> 'friends' -> 0 ->> 'online') = 'true', r2::text);
  r := sixm_private.friends_core(e, 'list', null, null);
  insert into t(name, ok, got) values ('account without a name can list, no presence stored for missing profiles', r = '{"ok":true,"friends":[]}' and not exists (select 1 from sixm_private.friend_presence where user_id = gen_random_uuid()), r::text);
  r := sixm_private.friends_core(a, 'request', nb, null); r2 := sixm_private.friends_core(b, 'request', na, null);
  insert into t(name, ok, got) values ('request to a friend: already_friends', r = '{"ok":false,"error":"already_friends"}' and r2 = r, r::text || r2::text);
  r := sixm_private.friends_core(a, 'accept', null, b); r2 := sixm_private.friends_core(a, 'cancel', null, b);
  insert into t(name, ok, got) values ('accepted cannot be accepted or cancelled again', r = '{"ok":false,"error":"not_found"}' and r2 = r, r::text || r2::text);
  delete from sixm_private.friend_rate where user_id = any(ids);

  -- friend picture: helper
  insert into t(name, ok, got) values ('friends can read each other''s current picture', sixm_private.friend_avatar_core(a, pb) and sixm_private.friend_avatar_core(b, pa), '');
  insert into t(name, ok, got) values ('not an older picture, not a stranger''s, not for a stranger, not signed out',
    not sixm_private.friend_avatar_core(a, pb_old) and not sixm_private.friend_avatar_core(a, pc) and not sixm_private.friend_avatar_core(c, pb)
    and not sixm_private.friend_avatar_core(null, pb) and not sixm_private.friend_avatar_core(a, null) and not sixm_private.friend_avatar_core(a, b::text || '/'), '');

  -- friend picture: the real storage rule, as a normal member
  insert into storage.objects (bucket_id, name) values ('avatars', pa), ('avatars', pb), ('avatars', pb_old), ('avatars', pc);
  perform set_config('request.jwt.claims', jsonb_build_object('sub', a, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*), bool_and(name in (pa, pb)) into n, v_ok from storage.objects where bucket_id = 'avatars' and name in (pa, pb, pb_old, pc);
  reset role;
  insert into t(name, ok, got) values ('member downloads own and friend''s current picture only', n = 2 and v_ok, n::text);
  perform set_config('request.jwt.claims', jsonb_build_object('sub', c, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*), bool_and(name = pc) into n, v_ok from storage.objects where bucket_id = 'avatars' and name in (pa, pb, pb_old, pc);
  reset role;
  insert into t(name, ok, got) values ('a stranger gets only their own picture', n = 1 and v_ok, n::text);
  perform set_config('request.jwt.claims', '', true);
  set local role anon;
  select count(*) into n from storage.objects where bucket_id = 'avatars' and name in (pa, pb, pb_old, pc);
  reset role;
  insert into t(name, ok, got) values ('signed out gets no picture', n = 0, n::text);

  -- remove revokes everything
  r := sixm_private.friends_core(a, 'remove', null, b); r2 := sixm_private.friends_core(b, 'list', null, null);
  insert into t(name, ok, got) values ('either friend can remove; gone for both', r = '{"ok":true,"friends":[]}' and r2 = r, r::text || r2::text);
  insert into t(name, ok, got) values ('picture access revoked after removal', not sixm_private.friend_avatar_core(a, pb) and not sixm_private.friend_avatar_core(b, pa), '');
  perform set_config('request.jwt.claims', jsonb_build_object('sub', a, 'role', 'authenticated')::text, true);
  set local role authenticated;
  select count(*), bool_and(name = pa) into n, v_ok from storage.objects where bucket_id = 'avatars' and name in (pa, pb, pb_old, pc);
  reset role;
  insert into t(name, ok, got) values ('storage download revoked after removal', n = 1 and v_ok, n::text);
  r := sixm_private.friends_core(a, 'remove', null, b);
  insert into t(name, ok, got) values ('removing again: not_found', r = '{"ok":false,"error":"not_found"}', r::text);

  -- decline, cancel, and the other friend removing
  r := sixm_private.friends_core(c, 'request', na, null); r2 := sixm_private.friends_core(a, 'decline', null, c);
  insert into t(name, ok, got) values ('recipient declines: request gone', (r -> 'friends' -> 0 ->> 'status') = 'outgoing' and r2 = '{"ok":true,"friends":[]}' and sixm_private.friends_core(c, 'list', null, null) = '{"ok":true,"friends":[]}', r2::text);
  r := sixm_private.friends_core(a, 'request', nc, null); r2 := sixm_private.friends_core(a, 'cancel', null, c);
  insert into t(name, ok, got) values ('sender cancels: request gone', (r -> 'friends' -> 0 ->> 'status') = 'outgoing' and r2 = '{"ok":true,"friends":[]}' and sixm_private.friends_core(c, 'list', null, null) = '{"ok":true,"friends":[]}', r2::text);
  r := sixm_private.friends_core(b, 'request', na, null); r := sixm_private.friends_core(a, 'accept', null, b); r2 := sixm_private.friends_core(a, 'remove', null, b);
  insert into t(name, ok, got) values ('new request after removal works; recipient side can remove too', (r -> 'friends' -> 0 ->> 'status') = 'friend' and r2 = '{"ok":true,"friends":[]}', r::text || r2::text);
  delete from sixm_private.friend_rate where user_id = any(ids);

  -- full state: friends first, then incoming, then outgoing
  r := sixm_private.friends_core(a, 'request', nb, null); r := sixm_private.friends_core(b, 'accept', null, a);
  r := sixm_private.friends_core(c, 'request', na, null); r := sixm_private.friends_core(a, 'request', nd, null);
  insert into t(name, ok, got) values ('every action returns the whole list incl. pending, ordered',
    jsonb_array_length(r -> 'friends') = 3 and (r #>> '{friends,0,status}') = 'friend' and (r #>> '{friends,1,status}') = 'incoming' and (r #>> '{friends,2,status}') = 'outgoing'
    and (r #>> '{friends,1,user_id}') = c::text and (r #> '{friends,1,avatar_path}') = 'null' and (r #> '{friends,2,avatar_path}') = 'null', r::text);
  delete from sixm_private.friend_rate where user_id = any(ids);

  -- database guards against races
  v_ok := false;
  begin insert into sixm_private.friendships (user_low, user_high, requested_by) values (x, x, x);
  exception when check_violation then v_ok := true; end;
  insert into t(name, ok, got) values ('self-friendship impossible in the table', v_ok, '');
  v_ok := false;
  begin insert into sixm_private.friendships (user_low, user_high, requested_by) values (greatest(a, b), least(a, b), a);
  exception when check_violation then v_ok := true; end;
  insert into t(name, ok, got) values ('reversed pair impossible in the table', v_ok, '');
  v_ok := false;
  begin insert into sixm_private.friendships (user_low, user_high, requested_by) values (least(a, b), greatest(a, b), b);
  exception when unique_violation then v_ok := true; end;
  insert into t(name, ok, got) values ('duplicate pair impossible in the table', v_ok, '');
  v_ok := false;
  begin insert into sixm_private.friendships (user_low, user_high, requested_by) values (least(x, q), greatest(x, q), a);
  exception when check_violation then v_ok := true; end;
  insert into t(name, ok, got) values ('requester must be one of the pair', v_ok, '');
  v_ok := false;
  begin insert into sixm_private.friendships (user_low, user_high, requested_by, status) values (least(x, q), greatest(x, q), x, 'accepted');
  exception when check_violation then v_ok := true; end;
  insert into t(name, ok, got) values ('accepted needs an acceptance time (explicit acceptance only)', v_ok, '');

  -- limit of 300 including pending, for sender and recipient
  for i in 1..300 loop
    o := gen_random_uuid();
    insert into sixm_private.friendships (user_low, user_high, requested_by) values (least(x, o), greatest(x, o), o);
  end loop;
  r := sixm_private.friends_core(x, 'request', nq, null);
  insert into t(name, ok, got) values ('sender at 300: limit', r = '{"ok":false,"error":"limit"}', r::text);
  r := sixm_private.friends_core(q, 'request', nx, null);
  insert into t(name, ok, got) values ('recipient at 300: limit', r = '{"ok":false,"error":"limit"}', r::text);
  delete from sixm_private.friendships where ctid in (select ctid from sixm_private.friendships where user_low = x or user_high = x limit 1);
  r := sixm_private.friends_core(q, 'request', nx, null);
  insert into t(name, ok, got) values ('at 299 a request goes through', (r #>> '{friends,0,status}') = 'outgoing' and (select count(*) = 300 from sixm_private.friendships where user_low = x or user_high = x), r::text);
  delete from sixm_private.friend_rate where user_id = any(ids);

  -- throttling, wrong names included
  v_ok := true;
  for i in 1..5 loop r := sixm_private.friends_core(d, 'request', 'zN' || sfx, null); v_ok := v_ok and r = '{"ok":false,"error":"not_found"}'; end loop;
  r := sixm_private.friends_core(d, 'request', 'zN' || sfx, null); r2 := sixm_private.friends_core(d, 'request', nc, null);
  insert into t(name, ok, got) values ('5 requests a minute, wrong names count; then rate_limit and nothing stored',
    v_ok and r = '{"ok":false,"error":"rate_limit"}' and r2 = r and not exists (select 1 from sixm_private.friendships where user_low = least(c, d) and user_high = greatest(c, d)), r::text || r2::text);
  r := sixm_private.friends_core(c, 'request', 'zN' || sfx, null);
  insert into t(name, ok, got) values ('throttle is per account', r = '{"ok":false,"error":"not_found"}', r::text);
  delete from sixm_private.friend_rate where user_id = d and action = 'request';
  update sixm_private.friend_rate set hits = 30 where user_id = d and action = 'request_hour';
  r := sixm_private.friends_core(d, 'request', nc, null);
  insert into t(name, ok, got) values ('30 requests an hour, then rate_limit', r = '{"ok":false,"error":"rate_limit"}', r::text);
  v_ok := true;
  for i in 1..20 loop r := sixm_private.friends_core(d, 'list', null, null); v_ok := v_ok and (r ->> 'ok') = 'true'; end loop;
  r := sixm_private.friends_core(d, 'list', null, null);
  insert into t(name, ok, got) values ('20 lists a minute (45 s pulse fits), then rate_limit', v_ok and r = '{"ok":false,"error":"rate_limit"}', r::text);
  v_ok := true;
  for i in 1..30 loop r := sixm_private.friends_core(d, 'decline', null, c); v_ok := v_ok and r = '{"ok":false,"error":"not_found"}'; end loop;
  r := sixm_private.friends_core(d, 'decline', null, c);
  insert into t(name, ok, got) values ('30 other actions a minute, then rate_limit', v_ok and r = '{"ok":false,"error":"rate_limit"}', r::text);
  update sixm_private.friend_rate set window_start = window_start - interval '3 hours' where user_id = d;
  r := sixm_private.friends_core(d, 'list', null, null);
  insert into t(name, ok, got) values ('old counters are cleared', (r ->> 'ok') = 'true' and (select count(*) = 1 from sixm_private.friend_rate where user_id = d), r::text);

  -- account deletion cascades through the profile
  delete from public.profiles where user_id = b;
  insert into t(name, ok, got) values ('deleting an account removes its friendships and presence',
    not exists (select 1 from sixm_private.friendships where user_low = b or user_high = b) and not exists (select 1 from sixm_private.friend_presence where user_id = b)
    and sixm_private.friends_core(a, 'list', null, null) #>> '{friends,0,user_id}' = c::text, '');

  -- privileges and unchanged neighbours
  insert into t(name, ok, got) values ('one sixm_friends, exact signature, returns jsonb',
    (select count(*) from pg_proc where proname = 'sixm_friends') = 1
    and (select pg_get_function_arguments(function_sig::regprocedure)) = 'p_action text, p_username text DEFAULT NULL::text, p_peer uuid DEFAULT NULL::uuid'
    and (select prorettype = 'jsonb'::regtype from pg_proc where oid = function_sig::regprocedure), (select pg_get_function_arguments(function_sig::regprocedure)));
  insert into t(name, ok, got) values ('definer with empty search_path', (select bool_and(prosecdef and proconfig = array['search_path=""']) from pg_proc where proname in ('sixm_friends', 'sixm_friend_avatar')), '');
  insert into t(name, ok, got) values ('execute: authenticated only',
    has_function_privilege('authenticated', function_sig, 'execute') and not has_function_privilege('anon', function_sig, 'execute') and not has_function_privilege('service_role', function_sig, 'execute')
    and has_function_privilege('authenticated', 'public.sixm_friend_avatar(text)', 'execute') and not has_function_privilege('anon', 'public.sixm_friend_avatar(text)', 'execute'), '');
  insert into t(name, ok, got) values ('no schema or table access for clients',
    not has_schema_privilege('anon', 'sixm_private', 'usage') and not has_schema_privilege('authenticated', 'sixm_private', 'usage')
    and (select bool_and(not has_table_privilege(r.role, c.oid, 'select,insert,update,delete')) from pg_class c cross join (values ('anon'), ('authenticated'), ('service_role')) r(role)
         where c.relnamespace = 'sixm_private'::regnamespace and c.relname in ('friendships', 'friend_presence', 'friend_rate')), '');
  insert into t(name, ok, got) values ('rls on, no policies in the private schema', (select bool_and(relrowsecurity) from pg_class where relnamespace = 'sixm_private'::regnamespace and relkind = 'r') and (select count(*) from pg_policies where schemaname = 'sixm_private') = 0, '');
  insert into t(name, ok, got) values ('private helpers not callable', (select bool_and(not has_function_privilege('authenticated', p.oid, 'execute') and not has_function_privilege('anon', p.oid, 'execute')) from pg_proc p where p.pronamespace = 'sixm_private'::regnamespace), '');
  insert into t(name, ok, got) values ('profiles still owner-only read, no client writes',
    (select count(*) = 1 and bool_and(cmd = 'SELECT' and qual ~ 'user_id = \( SELECT auth.uid\(\)') from pg_policies where schemaname = 'public' and tablename = 'profiles')
    and not has_table_privilege('authenticated', 'public.profiles', 'insert,update,delete') and not has_table_privilege('anon', 'public.profiles', 'select,insert,update,delete'),
    (select string_agg(policyname || ':' || cmd, ',') from pg_policies where schemaname = 'public' and tablename = 'profiles'));
  insert into t(name, ok, got) values ('avatars storage stays private with exactly three rules',
    (select not bk.public from storage.buckets bk where bk.id = 'avatars')
    and (select count(*) = 3 and count(*) filter (where cmd = 'SELECT') = 2 and count(*) filter (where cmd = 'INSERT') = 1 and bool_and(roles = '{authenticated}') from pg_policies where schemaname = 'storage' and tablename = 'objects' and (qual ~ 'avatars' or with_check ~ 'avatars')),
    (select string_agg(policyname || ':' || cmd, ',') from pg_policies where schemaname = 'storage' and tablename = 'objects' and (qual ~ 'avatars' or with_check ~ 'avatars')));
  insert into t(name, ok, got) values ('existing launcher functions untouched', (select count(*) = 4 from pg_proc where proname in ('sixm_pair', 'sixm_reconnect', 'sixm_turn_gate', 'sixm_windows_update')), '');

  select 'pass=' || count(*) filter (where coalesce(t.ok, false)) || ' fail=' || count(*) filter (where not coalesce(t.ok, false)) || ' FAILED: ' || coalesce(string_agg(t.name || ' => ' || coalesce(t.got, ''), ' | ' order by t.id) filter (where not coalesce(t.ok, false)), 'none') into res from t;
  raise exception 'SIXM_FRIENDS_SELFTEST %', res;
end;
$t$;
