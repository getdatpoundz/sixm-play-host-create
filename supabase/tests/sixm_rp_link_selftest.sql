-- Rollback-only self-test for public.sixm_rp_link. Synthetic accounts, friendships and payloads only.
-- No real account, role or friendship is changed: synthetic hosts are listed only inside this transaction, which never commits.
-- Every write here is rolled back.
-- Run it as a migration; it must fail with SIXM_RP_LINK_SELFTEST ... fail=0.
do $t$
#variable_conflict use_column
declare
  h uuid := gen_random_uuid(); h2 uuid := gen_random_uuid(); a uuid := gen_random_uuid(); b uuid := gen_random_uuid();
  p uuid := gen_random_uuid(); s uuid := gen_random_uuid();
  ids uuid[];
  offer constant text := 'SIXM1-offer_A-1'; offer2 constant text := 'SIXM1-offer_B-2'; answer constant text := 'SIXM1-answer_A-1';
  denied constant jsonb := '{"state":"denied"}'; invalid constant jsonb := '{"state":"invalid"}'; busy constant jsonb := '{"state":"busy"}';
  offline constant jsonb := '{"state":"offline"}'; waiting constant jsonb := '{"state":"waiting"}'; closed constant jsonb := '{"state":"closed"}';
  r jsonb; r2 jsonb; r3 jsonb; hr text; hr2 text; gr text; gr2 text; act text; v_ok boolean; n int; i int; res text; ts timestamptz;
  sig constant text := 'public.sixm_rp_link(text,text,text)';
  uuid_re constant text := '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
begin
  ids := array[h, h2, a, b, p, s];
  create temp table t (id serial, name text, ok boolean, got text) on commit drop;
  -- Calls the real public function the way the API does: the authenticated role plus the account's claims.
  create function pg_temp.rpc(u uuid, p_action text, p_room text default '', p_payload text default '') returns jsonb language plpgsql as $f$
  declare v jsonb;
  begin
    perform set_config('request.jwt.claims', case when u is null then '' else jsonb_build_object('sub', u, 'role', 'authenticated')::text end, true);
    set local role authenticated;
    v := public.sixm_rp_link(p_action, p_room, p_payload);
    reset role;
    return v;
  end $f$;

  insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at)
  select u, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', u::text || '@selftest.invalid', now() from unnest(ids) u;
  insert into public.profiles (user_id) select u from unnest(ids) u on conflict do nothing;
  insert into sixm_private.friendships (user_low, user_high, requested_by, status, accepted_at) values
    (least(h, a), greatest(h, a), a, 'accepted', now()), (least(h, b), greatest(h, b), h, 'accepted', now()),
    (least(h, p), greatest(h, p), p, 'pending', null), (least(a, s), greatest(a, s), s, 'accepted', now());

  -- installed host list: counts only, never ids
  insert into t(name, ok, got) values ('installed: exactly two hosts, both active admins',
    (select count(*) = 2 and bool_and(sixm_private.rp_link_may_host(user_id)) from sixm_private.rp_link_eligible), '');
  insert into t(name, ok, got) values ('no name is read at run time', not exists (select 1 from pg_proc where pronamespace = 'sixm_private'::regnamespace and proname like 'rp\_link\_%' and prosrc ~* 'display_name|getdat|profiles'), '');
  delete from sixm_private.rp_link_host where true;
  insert into public.user_roles (user_id, role) values (h, 'admin'), (h2, 'admin'), (s, 'admin');
  r := pg_temp.rpc(h, 'open'); r2 := pg_temp.rpc(h, 'status');
  insert into t(name, ok, got) values ('admin who is not listed: denied', r = denied and r2 = denied, r::text || r2::text);
  insert into sixm_private.rp_link_eligible (user_id) values (h), (h2);

  -- who may call
  v_ok := false;
  begin
    set local role anon;
    perform public.sixm_rp_link('status', '', '');
  exception when insufficient_privilege then v_ok := true; end;
  reset role;
  insert into t(name, ok, got) values ('anon cannot execute', v_ok, '');
  v_ok := false;
  begin
    set local role service_role;
    perform public.sixm_rp_link('status', '', '');
  exception when insufficient_privilege then v_ok := true; end;
  reset role;
  insert into t(name, ok, got) values ('service_role cannot execute', v_ok, '');
  v_ok := false;
  begin
    set local role authenticated;
    perform 1 from sixm_private.rp_link_guest;
  exception when insufficient_privilege then v_ok := true; end;
  reset role;
  insert into t(name, ok, got) values ('authenticated cannot read the tables', v_ok, '');
  r := pg_temp.rpc(null, 'status'); r2 := pg_temp.rpc(gen_random_uuid(), 'status');
  insert into t(name, ok, got) values ('no account or unknown account: denied', r = denied and r2 = denied, r::text || r2::text);

  -- offline
  r := pg_temp.rpc(h, 'status'); r2 := pg_temp.rpc(a, 'status');
  insert into t(name, ok, got) values ('status while offline', r = '{"state":"host","online":false,"busy":false}' and r2 = '{"state":"guest","online":false,"busy":false}', r::text || r2::text);
  r := pg_temp.rpc(a, 'knock', '', offer);
  insert into t(name, ok, got) values ('knock while offline', r = offline, r::text);

  -- open and host lease
  r := pg_temp.rpc(h, 'open'); hr := r ->> 'room';
  insert into t(name, ok, got) values ('open: exact shape, lower-case uuid', r = jsonb_build_object('state', 'open', 'room', hr) and hr ~ uuid_re, r::text);
  select extract(epoch from expires_at - clock_timestamp()) between 43 and 45 into v_ok from sixm_private.rp_link_host;
  insert into t(name, ok, got) values ('host lease is 45 seconds', v_ok, '');
  r := pg_temp.rpc(h, 'open');
  insert into t(name, ok, got) values ('second open while live: busy, first kept', r = busy and (select count(*) = 1 and bool_and(room::text = hr) from sixm_private.rp_link_host), r::text);
  r := pg_temp.rpc(a, 'status');
  insert into t(name, ok, got) values ('friend sees online and free, nothing else', r = '{"state":"guest","online":true,"busy":false}', r::text);
  update sixm_private.rp_link_host set expires_at = clock_timestamp() + interval '5 seconds';
  r := pg_temp.rpc(h, 'poll', hr);
  select extract(epoch from expires_at - clock_timestamp()) between 43 and 45 into v_ok from sixm_private.rp_link_host;
  insert into t(name, ok, got) values ('poll with no guest: waiting, lease refreshed', r = waiting and v_ok, r::text);
  r := pg_temp.rpc(h, 'poll', gen_random_uuid()::text);
  insert into t(name, ok, got) values ('poll with another id: invalid', r = invalid, r::text);

  -- denied accounts, every action
  v_ok := true; res := '';
  foreach act in array array['status', 'open', 'poll', 'knock', 'answer', 'wait', 'keep', 'close', 'nonsense'] loop
    r := pg_temp.rpc(s, act, case when act in ('poll', 'answer', 'wait', 'keep', 'close') then hr else '' end, case when act in ('knock', 'answer') then offer else '' end);
    r2 := pg_temp.rpc(p, act, case when act in ('poll', 'answer', 'wait', 'keep', 'close') then hr else '' end, case when act in ('knock', 'answer') then offer else '' end);
    v_ok := v_ok and r = denied and r2 = denied; res := res || act || r::text || r2::text;
  end loop;
  insert into t(name, ok, got) values ('non-friend and pending friend denied everywhere', v_ok, res);
  insert into t(name, ok, got) values ('they changed nothing', (select count(*) = 1 from sixm_private.rp_link_host) and not exists (select 1 from sixm_private.rp_link_guest), '');

  -- role separation
  r := pg_temp.rpc(a, 'open'); r2 := pg_temp.rpc(a, 'poll', hr); r3 := pg_temp.rpc(a, 'answer', hr, answer);
  insert into t(name, ok, got) values ('friend cannot open, poll or answer', r = denied and r2 = denied and r3 = denied, r::text || r2::text || r3::text);
  r := pg_temp.rpc(h, 'knock', '', offer); r2 := pg_temp.rpc(h, 'wait', hr); r3 := pg_temp.rpc(h, 'keep', hr);
  insert into t(name, ok, got) values ('host cannot knock, wait or keep', r = denied and r2 = denied and r3 = denied, r::text || r2::text || r3::text);
  r := pg_temp.rpc(a, 'close', hr);
  insert into t(name, ok, got) values ('friend cannot close the host', r = invalid and exists (select 1 from sixm_private.rp_link_host), r::text);

  -- input validation
  v_ok := true; res := '';
  for i in 1..8 loop
    r := pg_temp.rpc(a, 'knock', '', (array['', 'SIXM1-', 'sixm1-abc', 'SIXM1-a b', 'SIXM1-abc' || E'\n', 'SIXM1-é', 'xSIXM1-abc', 'SIXM1-' || repeat('a', 16379)])[i]);
    v_ok := v_ok and r = invalid; res := res || i || r::text;
  end loop;
  insert into t(name, ok, got) values ('bad payloads invalid', v_ok and not exists (select 1 from sixm_private.rp_link_guest), res);
  v_ok := true; res := '';
  for i in 1..5 loop
    r := pg_temp.rpc(h, 'poll', (array['', upper(hr), hr || E'\n', '{' || hr || '}', replace(hr, '-', '')])[i]);
    v_ok := v_ok and r = invalid; res := res || i || r::text;
  end loop;
  insert into t(name, ok, got) values ('malformed ids invalid', v_ok, res);
  r := pg_temp.rpc(h, null, '', ''); r2 := pg_temp.rpc(h, 'status', null, ''); r3 := pg_temp.rpc(h, 'status', '', null);
  insert into t(name, ok, got) values ('null arguments invalid', r = invalid and r2 = invalid and r3 = invalid, r::text || r2::text || r3::text);
  r := pg_temp.rpc(h, 'status', hr); r2 := pg_temp.rpc(h, 'poll', hr, offer); r3 := pg_temp.rpc(h, 'STATUS');
  insert into t(name, ok, got) values ('unexpected arguments or action invalid', r = invalid and r2 = invalid and r3 = invalid, r::text || r2::text || r3::text);
  delete from sixm_private.rp_link_rate where user_id = any(ids);
  r := pg_temp.rpc(a, 'knock', '', 'SIXM1-' || repeat('a', 16378));
  insert into t(name, ok, got) values ('longest payload accepted', r ->> 'state' = 'pending', r::text);
  r := pg_temp.rpc(a, 'close', r ->> 'room');
  insert into t(name, ok, got) values ('guest closes its own pending seat, host stays', r = closed and exists (select 1 from sixm_private.rp_link_host) and not exists (select 1 from sixm_private.rp_link_guest), r::text);

  -- knock, pending, one seat
  r := pg_temp.rpc(a, 'knock', '', offer); gr := r ->> 'room';
  insert into t(name, ok, got) values ('knock: exact shape, new id', r = jsonb_build_object('state', 'pending', 'room', gr) and gr ~ uuid_re and gr <> hr, r::text);
  select extract(epoch from expires_at - clock_timestamp()) between 58 and 60 into v_ok from sixm_private.rp_link_guest;
  insert into t(name, ok, got) values ('pending lives 60 seconds', v_ok, '');
  r := pg_temp.rpc(b, 'knock', '', offer2); r2 := pg_temp.rpc(a, 'knock', '', offer2);
  insert into t(name, ok, got) values ('second guest and repeat knock: busy, first kept', r = busy and r2 = busy and (select count(*) = 1 and bool_and(guest_id = a and offer = 'SIXM1-offer_A-1') from sixm_private.rp_link_guest), r::text || r2::text);
  v_ok := false;
  begin
    insert into sixm_private.rp_link_guest (room, host_room, guest_id, offer, expires_at) values (gen_random_uuid(), hr::uuid, b, offer2, now() + interval '1 minute');
  exception when unique_violation then v_ok := true; end;
  insert into t(name, ok, got) values ('the table itself cannot hold two guests', v_ok, '');
  insert into t(name, ok, got) values ('calls hold the shared exclusive lock', exists (select 1 from pg_locks where locktype = 'advisory' and pid = pg_backend_pid() and granted and mode = 'ExclusiveLock'), '');
  r := pg_temp.rpc(b, 'status'); r2 := pg_temp.rpc(h, 'status');
  insert into t(name, ok, got) values ('status busy without saying who', r = '{"state":"guest","online":true,"busy":true}' and r2 = '{"state":"host","online":true,"busy":true}', r::text || r2::text);
  r := pg_temp.rpc(a, 'wait', gr); r2 := pg_temp.rpc(a, 'keep', gr);
  insert into t(name, ok, got) values ('pending: wait is waiting, keep is invalid', r = waiting and r2 = invalid, r::text || r2::text);
  r := pg_temp.rpc(h, 'poll', hr); r2 := pg_temp.rpc(h, 'poll', hr);
  insert into t(name, ok, got) values ('poll returns the same offer each time', r = jsonb_build_object('state', 'offer', 'room', gr, 'peer', a, 'payload', offer) and r2 = r, r::text);

  -- wrong guest, wrong ids
  r := pg_temp.rpc(b, 'wait', gr); r2 := pg_temp.rpc(b, 'keep', gr); r3 := pg_temp.rpc(b, 'close', gr);
  insert into t(name, ok, got) values ('another friend cannot use the guest id', r = invalid and r2 = invalid and r3 = invalid and exists (select 1 from sixm_private.rp_link_guest where room = gr::uuid), r::text || r2::text || r3::text);
  r := pg_temp.rpc(a, 'wait', hr); r2 := pg_temp.rpc(h, 'answer', hr, answer); r3 := pg_temp.rpc(h, 'answer', gr, 'bad');
  insert into t(name, ok, got) values ('host id is no guest id; bad answer refused', r = invalid and r2 = invalid and r3 = invalid, r::text || r2::text || r3::text);

  -- answer and connected
  r := pg_temp.rpc(h, 'answer', gr, answer);
  insert into t(name, ok, got) values ('answer: sent, offer removed', r = '{"state":"sent"}' and (select offer is null and answer = 'SIXM1-answer_A-1' from sixm_private.rp_link_guest), r::text);
  r := pg_temp.rpc(h, 'answer', gr, answer);
  insert into t(name, ok, got) values ('answer only works while pending', r = invalid, r::text);
  r := pg_temp.rpc(a, 'wait', gr); r2 := pg_temp.rpc(a, 'wait', gr);
  insert into t(name, ok, got) values ('wait returns the answer, repeatable', r = jsonb_build_object('state', 'answer', 'payload', answer) and r2 = r, r::text);
  r := pg_temp.rpc(b, 'wait', gr);
  insert into t(name, ok, got) values ('another friend cannot read the answer', r = invalid, r::text);
  r := pg_temp.rpc(h, 'poll', hr);
  insert into t(name, ok, got) values ('poll: connected without a payload', r = jsonb_build_object('state', 'connected', 'room', gr, 'peer', a), r::text);
  r := pg_temp.rpc(b, 'knock', '', offer2);
  insert into t(name, ok, got) values ('knock while connected: busy', r = busy, r::text);
  update sixm_private.rp_link_guest set expires_at = clock_timestamp() + interval '5 seconds';
  r := pg_temp.rpc(a, 'keep', gr);
  select extract(epoch from expires_at - clock_timestamp()) between 43 and 45 into v_ok from sixm_private.rp_link_guest;
  insert into t(name, ok, got) values ('keep: connected, guest lease 45 seconds', r = '{"state":"connected"}' and v_ok, r::text);
  select expires_at into ts from sixm_private.rp_link_guest;
  perform pg_temp.rpc(h, 'poll', hr); perform pg_temp.rpc(a, 'wait', gr);
  insert into t(name, ok, got) values ('only keep extends the guest', (select expires_at = ts from sixm_private.rp_link_guest), '');
  update sixm_private.rp_link_guest set answered_at = clock_timestamp() - interval '61 seconds';
  r := pg_temp.rpc(a, 'wait', gr); r2 := pg_temp.rpc(a, 'keep', gr);
  insert into t(name, ok, got) values ('answer removed after 60 seconds, connection stays', r = invalid and r2 = '{"state":"connected"}' and (select answer is null from sixm_private.rp_link_guest), r::text || r2::text);

  -- guest release and expiry
  r := pg_temp.rpc(a, 'close', gr); r2 := pg_temp.rpc(h, 'poll', hr);
  insert into t(name, ok, got) values ('guest closes: host waits again', r = closed and r2 = waiting, r::text || r2::text);
  delete from sixm_private.rp_link_rate where user_id = any(ids);
  r := pg_temp.rpc(b, 'knock', '', offer2); gr2 := r ->> 'room';
  r := pg_temp.rpc(a, 'close', gr); r2 := pg_temp.rpc(h, 'close', gr); r3 := pg_temp.rpc(h, 'answer', gr, answer);
  insert into t(name, ok, got) values ('stale guest id cannot touch the new guest', r = invalid and r2 = invalid and r3 = invalid and exists (select 1 from sixm_private.rp_link_guest where room = gr2::uuid and guest_id = b), r::text || r2::text || r3::text);
  r := pg_temp.rpc(h, 'close', gr2); r2 := pg_temp.rpc(h, 'poll', hr);
  insert into t(name, ok, got) values ('host releases only the guest', r = closed and r2 = waiting, r::text || r2::text);
  r := pg_temp.rpc(a, 'knock', '', offer); gr := r ->> 'room';
  update sixm_private.rp_link_guest set expires_at = clock_timestamp();
  r := pg_temp.rpc(h, 'answer', gr, answer); r2 := pg_temp.rpc(a, 'wait', gr); r3 := pg_temp.rpc(h, 'poll', hr);
  insert into t(name, ok, got) values ('expired pending: gone for both, offer purged', r = invalid and r2 = invalid and r3 = waiting and not exists (select 1 from sixm_private.rp_link_guest), r::text || r2::text || r3::text);
  r := pg_temp.rpc(a, 'knock', '', offer); gr := r ->> 'room';
  perform pg_temp.rpc(h, 'answer', gr, answer);
  update sixm_private.rp_link_guest set expires_at = clock_timestamp();
  r := pg_temp.rpc(a, 'keep', gr); r2 := pg_temp.rpc(h, 'poll', hr);
  insert into t(name, ok, got) values ('expired guest cannot be kept alive', r = invalid and r2 = waiting, r::text || r2::text);

  -- host expiry and stale host id
  r := pg_temp.rpc(a, 'knock', '', offer); gr := r ->> 'room';
  update sixm_private.rp_link_host set expires_at = clock_timestamp();
  r := pg_temp.rpc(a, 'wait', gr); r2 := pg_temp.rpc(h, 'poll', hr); r3 := pg_temp.rpc(a, 'status');
  insert into t(name, ok, got) values ('expired host: guest dropped, poll does not revive it', r = offline and r2 = invalid and r3 = '{"state":"guest","online":false,"busy":false}' and not exists (select 1 from sixm_private.rp_link_guest), r::text || r2::text || r3::text);
  r := pg_temp.rpc(h, 'open'); hr2 := r ->> 'room';
  r := pg_temp.rpc(a, 'knock', '', offer); gr2 := r ->> 'room';
  r := pg_temp.rpc(h, 'close', hr); r2 := pg_temp.rpc(h, 'poll', hr); r3 := pg_temp.rpc(a, 'wait', gr);
  insert into t(name, ok, got) values ('stale host and guest ids cannot touch the new session', hr2 <> hr and r = invalid and r2 = invalid and r3 = invalid and exists (select 1 from sixm_private.rp_link_guest where room = gr2::uuid and host_room = hr2::uuid), r::text || r2::text || r3::text);
  r := pg_temp.rpc(h, 'close', hr2); r2 := pg_temp.rpc(a, 'wait', gr2); r3 := pg_temp.rpc(h, 'close', hr2);
  insert into t(name, ok, got) values ('host close drops both; repeating it is invalid', r = closed and r2 = offline and r3 = invalid and not exists (select 1 from sixm_private.rp_link_host) and not exists (select 1 from sixm_private.rp_link_guest), r::text || r2::text || r3::text);

  -- revoked friendship while connected
  delete from sixm_private.rp_link_rate where user_id = any(ids);
  hr := pg_temp.rpc(h, 'open') ->> 'room'; gr := pg_temp.rpc(a, 'knock', '', offer) ->> 'room';
  perform pg_temp.rpc(h, 'answer', gr, answer);
  delete from sixm_private.friendships where user_low = least(h, a) and user_high = greatest(h, a);
  r := pg_temp.rpc(h, 'poll', hr);
  insert into t(name, ok, got) values ('unfriended while connected: host poll disconnects', r = waiting and not exists (select 1 from sixm_private.rp_link_guest), r::text);
  r := pg_temp.rpc(a, 'keep', gr); r2 := pg_temp.rpc(a, 'wait', gr); r3 := pg_temp.rpc(a, 'status');
  insert into t(name, ok, got) values ('unfriended guest: denied everywhere', r = denied and r2 = denied and r3 = denied, r::text || r2::text || r3::text);
  gr := pg_temp.rpc(b, 'knock', '', offer2) ->> 'room';
  perform pg_temp.rpc(h, 'answer', gr, answer);
  update sixm_private.friendships set status = 'pending', accepted_at = null where user_low = least(h, b) and user_high = greatest(h, b);
  r := pg_temp.rpc(b, 'keep', gr);
  insert into t(name, ok, got) values ('guest''s own keep after revocation: denied and seat released', r = denied and not exists (select 1 from sixm_private.rp_link_guest), r::text);
  update sixm_private.friendships set status = 'accepted', accepted_at = now() where user_low = least(h, b) and user_high = greatest(h, b);

  -- account state is read live
  v_ok := true; res := '';
  for i in 1..4 loop
    delete from sixm_private.rp_link_rate where user_id = any(ids);
    gr := pg_temp.rpc(b, 'knock', '', offer2) ->> 'room';
    update auth.users set banned_until = case when i = 1 then now() + interval '1 day' end, deleted_at = case when i = 2 then now() end,
      is_anonymous = (i = 3), email_confirmed_at = case when i = 4 then null else now() end where id = b;
    r := pg_temp.rpc(b, 'wait', gr); r2 := pg_temp.rpc(h, 'poll', hr);
    v_ok := v_ok and gr is not null and r = denied and r2 = waiting; res := res || i || r::text || r2::text;
    update auth.users set banned_until = null, deleted_at = null, is_anonymous = false, email_confirmed_at = now() where id = b;
  end loop;
  insert into t(name, ok, got) values ('banned, deleted, anonymous or unconfirmed guest: denied and dropped', v_ok, res);
  gr := pg_temp.rpc(b, 'knock', '', offer2) ->> 'room';
  update auth.users set banned_until = now() + interval '1 day' where id = h;
  r := pg_temp.rpc(h, 'poll', hr); r2 := pg_temp.rpc(b, 'wait', gr);
  insert into t(name, ok, got) values ('banned admin: denied, session gone', r = denied and r2 = denied and not exists (select 1 from sixm_private.rp_link_host), r::text || r2::text);
  update auth.users set banned_until = null where id = h;

  -- admin role lost while online
  hr := pg_temp.rpc(h, 'open') ->> 'room';
  delete from public.user_roles where user_id = h;
  r := pg_temp.rpc(h, 'poll', hr); r2 := pg_temp.rpc(b, 'knock', '', offer2);
  insert into t(name, ok, got) values ('host loses admin: denied, lease dropped', r = denied and r2 = denied and not exists (select 1 from sixm_private.rp_link_host), r::text || r2::text);
  insert into public.user_roles (user_id, role) values (h, 'admin');

  -- two eligible hosts, both directions: x hosts, y is the other admin
  for i in 1..2 loop
    declare
      x uuid := case i when 1 then h else h2 end; y uuid := case i when 1 then h2 else h end;
      d text := case i when 1 then 'first hosts: ' else 'second hosts: ' end;
      host_idle constant jsonb := '{"state":"host","online":false,"busy":false}';
    begin
      delete from sixm_private.rp_link_rate where user_id = any(ids);
      delete from sixm_private.rp_link_host where true;
      delete from sixm_private.friendships where user_low = least(h, h2) and user_high = greatest(h, h2);
      r := pg_temp.rpc(x, 'status'); r2 := pg_temp.rpc(y, 'status');
      insert into t(name, ok, got) values (d || 'idle, both admins are hosts', r = host_idle and r2 = host_idle, r::text || r2::text);
      r := pg_temp.rpc(y, 'knock', '', offer); r2 := pg_temp.rpc(y, 'wait', gen_random_uuid()::text);
      insert into t(name, ok, got) values (d || 'idle, admins who are not friends cannot act as guest', r = denied and r2 = denied, r::text || r2::text);
      hr := pg_temp.rpc(x, 'open') ->> 'room';

      -- other admin without a friendship, then with a pending one
      for n in 1..2 loop
        v_ok := true; res := '';
        foreach act in array array['status', 'open', 'poll', 'knock', 'answer', 'wait', 'keep', 'close', 'nonsense'] loop
          r := pg_temp.rpc(y, act, case when act in ('poll', 'answer', 'wait', 'keep', 'close') then hr else '' end, case when act in ('knock', 'answer') then offer else '' end);
          v_ok := v_ok and r = denied; res := res || act || r::text;
        end loop;
        insert into t(name, ok, got) values (d || (array['no', 'pending'])[n] || ' friendship, other admin denied everywhere', v_ok and (select count(*) = 1 and bool_and(host_id = x and room::text = hr) from sixm_private.rp_link_host), res);
        if n = 1 then
          insert into sixm_private.friendships (user_low, user_high, requested_by, status) values (least(h, h2), greatest(h, h2), y, 'pending');
        end if;
      end loop;
      update sixm_private.friendships set status = 'accepted', accepted_at = now() where user_low = least(h, h2) and user_high = greatest(h, h2);
      delete from sixm_private.rp_link_rate where user_id = any(ids);

      r := pg_temp.rpc(y, 'status'); r2 := pg_temp.rpc(x, 'status');
      insert into t(name, ok, got) values (d || 'other admin is a guest, owner stays host', r = '{"state":"guest","online":true,"busy":false}' and r2 = '{"state":"host","online":true,"busy":false}', r::text || r2::text);
      r := pg_temp.rpc(y, 'open'); r2 := pg_temp.rpc(y, 'poll', hr); r3 := pg_temp.rpc(y, 'close', hr);
      insert into t(name, ok, got) values (d || 'other admin cannot take over, poll or close the lease', r = busy and r2 = invalid and r3 = invalid and (select count(*) = 1 and bool_and(host_id = x and room::text = hr) from sixm_private.rp_link_host), r::text || r2::text || r3::text);

      -- a friend's seat is not the other admin's to answer, read or close
      if i = 1 then
        gr := pg_temp.rpc(b, 'knock', '', offer2) ->> 'room';
        r := pg_temp.rpc(y, 'answer', gr, answer); r2 := pg_temp.rpc(y, 'wait', gr); r3 := pg_temp.rpc(y, 'close', gr);
        insert into t(name, ok, got) values (d || 'other admin cannot answer, read or close a guest seat', gr is not null and r = invalid and r2 = invalid and r3 = invalid and (select answered_at is null and guest_id = b from sixm_private.rp_link_guest), r::text || r2::text || r3::text);
        r := pg_temp.rpc(y, 'knock', '', offer);
        insert into t(name, ok, got) values (d || 'seat taken, other admin gets busy', r = busy, r::text);
        perform pg_temp.rpc(b, 'close', gr);
      else
        r := pg_temp.rpc(b, 'status'); r2 := pg_temp.rpc(b, 'knock', '', offer2);
        insert into t(name, ok, got) values (d || 'friend of only the idle admin is denied', r = denied and r2 = denied and not exists (select 1 from sixm_private.rp_link_guest), r::text || r2::text);
      end if;

      -- full connection with the other admin as guest
      gr := pg_temp.rpc(y, 'knock', '', offer) ->> 'room';
      r := pg_temp.rpc(y, 'answer', gr, answer);
      insert into t(name, ok, got) values (d || 'admin guest cannot answer itself', r = invalid, r::text);
      r := pg_temp.rpc(x, 'poll', hr); r2 := pg_temp.rpc(x, 'answer', gr, answer); r3 := pg_temp.rpc(y, 'wait', gr);
      insert into t(name, ok, got) values (d || 'offer, answer and wait work for the admin guest', r = jsonb_build_object('state', 'offer', 'room', gr, 'peer', y, 'payload', offer) and r2 = '{"state":"sent"}' and r3 = jsonb_build_object('state', 'answer', 'payload', answer), r::text || r2::text || r3::text);
      r := pg_temp.rpc(y, 'keep', gr); r2 := pg_temp.rpc(x, 'poll', hr);
      insert into t(name, ok, got) values (d || 'both connected', r = '{"state":"connected"}' and r2 = jsonb_build_object('state', 'connected', 'room', gr, 'peer', y), r::text || r2::text);

      -- unfriended while connected
      delete from sixm_private.friendships where user_low = least(h, h2) and user_high = greatest(h, h2);
      r := pg_temp.rpc(y, 'keep', gr); r2 := pg_temp.rpc(x, 'poll', hr); r3 := pg_temp.rpc(y, 'open');
      insert into t(name, ok, got) values (d || 'unfriended admin guest: denied, seat freed, host stays', r = denied and r2 = waiting and r3 = denied, r::text || r2::text || r3::text);
      insert into sixm_private.friendships (user_low, user_high, requested_by, status, accepted_at) values (least(h, h2), greatest(h, h2), y, 'accepted', now());

      -- handover: close, expiry and lost role
      delete from sixm_private.rp_link_rate where user_id = any(ids);
      gr := pg_temp.rpc(y, 'knock', '', offer) ->> 'room';
      r := pg_temp.rpc(x, 'close', hr); r2 := pg_temp.rpc(y, 'wait', gr); r3 := pg_temp.rpc(y, 'knock', '', offer);
      insert into t(name, ok, got) values (d || 'closed: admin guest hears offline', r = closed and r2 = offline and r3 = offline, r::text || r2::text || r3::text);
      r := pg_temp.rpc(y, 'status'); r2 := pg_temp.rpc(y, 'open'); hr2 := r2 ->> 'room'; r3 := pg_temp.rpc(x, 'status');
      insert into t(name, ok, got) values (d || 'handover after close', r = host_idle and r2 ->> 'state' = 'open' and r3 = '{"state":"guest","online":true,"busy":false}', r::text || r2::text || r3::text);
      r := pg_temp.rpc(x, 'poll', hr); r2 := pg_temp.rpc(x, 'close', hr); r3 := pg_temp.rpc(x, 'open');
      insert into t(name, ok, got) values (d || 'old host''s stale id cannot touch the new lease', r = invalid and r2 = invalid and r3 = busy and (select host_id = y and room::text = hr2 from sixm_private.rp_link_host), r::text || r2::text || r3::text);
      update sixm_private.rp_link_host set expires_at = clock_timestamp();
      r := pg_temp.rpc(x, 'open'); hr := r ->> 'room'; r2 := pg_temp.rpc(y, 'poll', hr2);
      insert into t(name, ok, got) values (d || 'handover after expiry, expired host cannot return', r ->> 'state' = 'open' and r2 = invalid and (select host_id = x from sixm_private.rp_link_host), r::text || r2::text);
      gr := pg_temp.rpc(y, 'knock', '', offer) ->> 'room';
      delete from public.user_roles where user_id = x;
      r := pg_temp.rpc(y, 'wait', gr); r2 := pg_temp.rpc(y, 'open'); hr2 := r2 ->> 'room'; r3 := pg_temp.rpc(x, 'status');
      insert into t(name, ok, got) values (d || 'host loses role: seat gone, other admin hosts, former admin is only a friend', r <> waiting and r2 ->> 'state' = 'open' and r3 = '{"state":"guest","online":true,"busy":false}', r::text || r2::text || r3::text);
      r := pg_temp.rpc(x, 'open'); r2 := pg_temp.rpc(x, 'poll', hr2);
      insert into t(name, ok, got) values (d || 'former admin cannot host', r = denied and r2 = denied, r::text || r2::text);
      insert into public.user_roles (user_id, role) values (x, 'admin');
      perform pg_temp.rpc(y, 'close', hr2);
    end;
  end loop;
  delete from sixm_private.friendships where user_low = least(h, h2) and user_high = greatest(h, h2);

  -- limits
  delete from sixm_private.rp_link_rate where user_id = any(ids);
  hr := pg_temp.rpc(h, 'open') ->> 'room'; v_ok := true;
  for i in 1..90 loop v_ok := v_ok and pg_temp.rpc(h, 'poll', hr) = waiting; end loop;
  insert into t(name, ok, got) values ('90 polls in a minute are fine', v_ok, '');
  update sixm_private.rp_link_rate set hits = 180, window_start = date_trunc('minute', clock_timestamp()) + interval '1 minute' where user_id = h and action = 'call';
  r := pg_temp.rpc(h, 'poll', hr); r2 := pg_temp.rpc(b, 'status');
  insert into t(name, ok, got) values ('over 180 a minute: limited, others unaffected', r = '{"state":"limited"}' and r2 ->> 'state' = 'guest', r::text || r2::text);
  update sixm_private.rp_link_rate set window_start = window_start - interval '3 minutes' where user_id = h and action = 'call';
  r := pg_temp.rpc(h, 'poll', hr);
  insert into t(name, ok, got) values ('next minute works again', r = waiting and (select hits = 1 from sixm_private.rp_link_rate where user_id = h and action = 'call'), r::text);
  update sixm_private.rp_link_rate set hits = 20, window_start = date_trunc('minute', clock_timestamp()) + interval '1 minute' where user_id = h and action = 'start';
  insert into sixm_private.rp_link_rate values (b, 'start', date_trunc('minute', clock_timestamp()) + interval '1 minute', 20);
  r := pg_temp.rpc(h, 'open'); r2 := pg_temp.rpc(b, 'knock', '', offer2); r3 := pg_temp.rpc(h, 'poll', hr);
  insert into t(name, ok, got) values ('over 20 open/knock a minute: limited, poll still works', r = '{"state":"limited"}' and r2 = r and r3 = waiting, r::text || r2::text || r3::text);
  update sixm_private.rp_link_rate set window_start = now() - interval '11 minutes' where user_id = s;
  insert into sixm_private.rp_link_rate values (s, 'start', now() - interval '11 minutes', 1) on conflict do nothing;
  perform pg_temp.rpc(h, 'status');
  insert into t(name, ok, got) values ('old counters purged', not exists (select 1 from sixm_private.rp_link_rate where user_id = s), '');

  -- installation
  insert into t(name, ok, got) values ('only authenticated may execute', has_function_privilege('authenticated', sig, 'execute') and not has_function_privilege('anon', sig, 'execute') and not has_function_privilege('service_role', sig, 'execute')
    and not exists (select 1 from pg_proc f, aclexplode(f.proacl) x where f.oid = sig::regprocedure and x.grantee = 0), '');
  insert into t(name, ok, got) values ('security definer, empty search path, jsonb, one overload',
    (select count(*) = 1 and bool_and(prosecdef and proconfig = array['search_path=""'] and prorettype = 'jsonb'::regtype) from pg_proc where proname = 'sixm_rp_link'), '');
  select count(*) into n from pg_proc f where f.pronamespace = 'sixm_private'::regnamespace and f.proname like 'rp\_link\_%';
  insert into t(name, ok, got) values ('helpers locked, empty search path', n = 5 and (select bool_and(not has_function_privilege('authenticated', f.oid, 'execute') and not has_function_privilege('anon', f.oid, 'execute') and not has_function_privilege('service_role', f.oid, 'execute') and f.proconfig = array['search_path=""'])
    from pg_proc f where f.pronamespace = 'sixm_private'::regnamespace and f.proname like 'rp\_link\_%'), n::text);
  insert into t(name, ok, got) values ('tables locked: rls, no policies, no grants, signalling not logged',
    (select count(*) = 4 and count(*) filter (where c.relpersistence = 'u') = 3 and bool_and(c.relrowsecurity and not has_table_privilege(x.r, c.oid, 'select,insert,update,delete,truncate,references,trigger')) from pg_class c, (values ('anon')) x(r) where c.relnamespace = 'sixm_private'::regnamespace and c.relkind = 'r' and c.relname like 'rp\_link\_%')
    and (select bool_and(not has_table_privilege(x.r, c.oid, 'select,insert,update,delete,truncate,references,trigger')) from pg_class c, (values ('authenticated'), ('service_role')) x(r) where c.relnamespace = 'sixm_private'::regnamespace and c.relkind = 'r' and c.relname like 'rp\_link\_%')
    and not exists (select 1 from pg_policies where schemaname = 'sixm_private'), '');

  select 'pass=' || count(*) filter (where coalesce(t.ok, false)) || ' fail=' || count(*) filter (where not coalesce(t.ok, false)) || ' FAILED: ' || coalesce(string_agg(t.name || ' => ' || coalesce(t.got, ''), ' | ' order by t.id) filter (where not coalesce(t.ok, false)), 'none') into res from t;
  raise exception 'SIXM_RP_LINK_SELFTEST %', res;
end;
$t$;
