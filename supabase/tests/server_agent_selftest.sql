-- Rollback-only self-test for the server agent API, verified players, the command queue, staff and the public
-- server list. Synthetic accounts (@selftest.invalid) and servers only; it never reads or changes real ones.
-- It always ends with an exception that carries the results, so nothing it writes is kept.
-- Run it as a migration; it must fail with SERVER_AGENT_SELFTEST ... fail=0.
do $t$
declare
  o uuid := gen_random_uuid(); o2 uuid := gen_random_uuid(); s uuid := gen_random_uuid(); m uuid := gen_random_uuid();
  p uuid := gen_random_uuid(); z uuid := gen_random_uuid(); adm uuid := gen_random_uuid();
  sfx text := substr(md5(random()::text || clock_timestamp()::text), 1, 10);
  va text := encode(sha256(convert_to('lic-a' || sfx, 'UTF8')), 'hex'); vb text := encode(sha256(convert_to('lic-b' || sfx, 'UTF8')), 'hex');
  vc text := encode(sha256(convert_to('lic-c' || sfx, 'UTF8')), 'hex');
  ta text := encode(sha256(convert_to('tok-a' || sfx, 'UTF8')), 'hex'); ta2 text := encode(sha256(convert_to('tok-a2' || sfx, 'UTF8')), 'hex');
  tb text := encode(sha256(convert_to('tok-b' || sfx, 'UTF8')), 'hex');
  sa uuid; sb uuid; r jsonb; r2 jsonb; k1 uuid; k2 uuid; ticket text; ticket2 text; res text; acc text[];
  fns constant text[] := array[
    'public.server_agent_register(text,text,text,integer,text[])', 'public.server_agent_heartbeat(text,text,text,integer,integer,integer,integer,jsonb,jsonb)',
    'public.server_agent_ack(text,uuid,text,text)', 'public.server_agent_verify_player(text,text)', 'public.server_agent_session(text)',
    'public.server_online(uuid)', 'public.server_access(uuid,uuid)', 'public.server_command_queue(uuid,uuid,text,jsonb)',
    'public.server_staff_action(uuid,uuid,text,uuid,text,text[])', 'public.server_log(uuid,uuid,text,text)', 'public.server_license_rotate(uuid,uuid,text,text)'];
  tables constant text[] := array['server_agent_sessions', 'server_status', 'server_player_tickets', 'server_players', 'server_commands',
    'server_staff', 'server_staff_attempts', 'server_activity', 'server_favourites'];
begin
  create temp table t (id serial, name text, ok boolean, got text) on commit drop;
  update public.feature_access set is_public = true; -- rolled back; closed features have their own self-test
  insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at)
  select u, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', n || sfx || '@selftest.invalid', now()
    from unnest(array[o, o2, s, m, p, z, adm], array['o', 'p', 'q', 'r', 's', 't', 'u']) as x(u, n);
  insert into public.profiles (user_id, display_name)
  select u, n || sfx from unnest(array[o, o2, s, m, p, z, adm], array['zO', 'zP', 'zS', 'zM', 'zY', 'zZ', 'zA']) as x(u, n);
  insert into public.user_roles (user_id, role) values (adm, 'admin');
  update public.membership_plans set license_limit = 1, slot_limit = 16, public_listing = false where id = 'starter';
  update public.membership_plans set slot_limit = 64, public_listing = true where id = 'creator';

  sa := (public.server_create(o, 'st-a-' || sfx, 'Self Test A', '', 'rp', '', '', 32, null, va, 'aaaa')->>'id')::uuid;
  sb := (public.server_create(o2, 'st-b-' || sfx, 'Self Test B', '', 'freeroam', '', '', 20, null, vb, 'bbbb')->>'id')::uuid;
  insert into t(name, ok, got) values ('two synthetic servers', sa is not null and sb is not null, '');

  -- registration
  r := public.server_agent_register(vc, ta, '0.20.65', 1, array['status']);
  insert into t(name, ok, got) values ('unknown license: unauthorized', r->>'error' = 'unauthorized', r::text);
  r := public.server_agent_register('nope', ta, '0.20.65', 1, array['status']);
  insert into t(name, ok, got) values ('malformed license digest: unauthorized', r->>'error' = 'unauthorized', r::text);
  r := public.server_agent_register(va, ta, '0.20.65', 2, array['status']);
  insert into t(name, ok, got) values ('other protocol: refused', r->>'error' = 'protocol', r::text);
  insert into t(name, ok, got) values ('refused registration stores nothing', not exists (select 1 from public.server_agent_sessions where server_id = sa), '');
  r := public.server_agent_register(va, ta, '0.20.65', 1, array['status', 'players', 'announce', 'shell', 'files']);
  insert into t(name, ok, got) values ('registration works, capacity is the lowest limit', (r->>'ok')::boolean and (r->>'capacity')::int = 16 and r->>'server_id' = sa::text, r::text);
  insert into t(name, ok, got) values ('unknown capabilities are dropped', r->'capabilities' = '["announce","players","status"]'::jsonb, (r->'capabilities')::text);
  insert into t(name, ok, got) values ('registered but silent: not online', not public.server_online(sa), '');
  r := public.server_agent_register(vb, tb, '0.20.65', 1, array['status', 'players', 'announce', 'kick']);
  insert into t(name, ok, got) values ('second server registers', (r->>'ok')::boolean and (r->>'capacity')::int = 16, r::text);

  -- heartbeat
  r := public.server_agent_heartbeat(tb || 'x', 'A', null, 1, 0, 32, 30, '[]', '[]');
  insert into t(name, ok, got) values ('unknown session: unauthorized', r->>'error' = 'unauthorized', r::text);
  r := public.server_agent_heartbeat(ta, 'Self Test A', '203.0.113.5:30121', 99, 99, 99, 30, '[{"id":"freeroam","name":"Free Roam","players":2,"capacity":32}]', '[]');
  insert into t(name, ok, got) values ('report accepted', (r->>'ok')::boolean and r->'commands' = '[]'::jsonb, r::text);
  insert into t(name, ok, got) values ('figures clamped to the mode limit', (select active_players = 32 and reserved_seats = 32 and capacity = 32 and address = '203.0.113.5:30121' from public.server_status where server_id = sa), '');
  insert into t(name, ok, got) values ('reporting server is online', public.server_online(sa) and not public.server_online(sb), '');
  r := public.server_agent_heartbeat(ta, 'A', null, 1, 0, 32, 30, '[]', '[]');
  insert into t(name, ok, got) values ('second report within 5 seconds: rate limit', r->>'error' = 'rate_limit', r::text);
  update public.server_status set heartbeat_at = now() - interval '2 minutes' where server_id = sa;
  insert into t(name, ok, got) values ('stale report: offline', not public.server_online(sa), '');
  r := public.server_agent_heartbeat(ta, 'A', 'not-an-address', 2, 1, 32, 30, '{"x":1}', '[]');
  insert into t(name, ok, got) values ('bad address and rooms are dropped, not stored', (r->>'ok')::boolean and (select address is null and rooms = '[]'::jsonb and active_players = 2 from public.server_status where server_id = sa), r::text);

  -- player tickets
  insert into t(name, ok, got) values ('no session: no ticket', public.sixm_server_ticket(sa) is null, '');
  perform set_config('request.jwt.claims', jsonb_build_object('sub', gen_random_uuid(), 'role', 'authenticated')::text, true);
  insert into t(name, ok, got) values ('unknown account: no ticket', public.sixm_server_ticket(sa) is null, '');
  perform set_config('request.jwt.claims', jsonb_build_object('sub', p, 'role', 'authenticated')::text, true);
  insert into t(name, ok, got) values ('unknown server: no ticket', public.sixm_server_ticket(gen_random_uuid()) is null, '');
  ticket := public.sixm_server_ticket(sa);
  ticket2 := public.sixm_server_ticket(sb);
  insert into t(name, ok, got) values ('ticket is 64 hex characters', ticket ~ '^[0-9a-f]{64}$' and ticket2 ~ '^[0-9a-f]{64}$' and ticket <> ticket2, '');
  insert into t(name, ok, got) values ('only a digest is stored', not exists (select 1 from public.server_player_tickets where ticket_hash in (ticket, ticket2)) and (select count(*) = 2 from public.server_player_tickets where account_id = p), '');
  insert into t(name, ok, got) values ('ticket lives 60 seconds', (select bool_and(expires_at = created_at + interval '60 seconds') from public.server_player_tickets where account_id = p), '');
  r := public.server_agent_verify_player(ta, encode(sha256(convert_to(ticket2, 'UTF8')), 'hex'));
  insert into t(name, ok, got) values ('ticket for another server: invalid', r->>'error' = 'invalid', r::text);
  r := public.server_agent_verify_player(ta, encode(sha256(convert_to(ticket, 'UTF8')), 'hex'));
  insert into t(name, ok, got) values ('ticket verifies the account', (r->>'ok')::boolean and r->>'account_id' = p::text and r->>'display_name' = 'zY' || sfx, r::text);
  r := public.server_agent_verify_player(ta, encode(sha256(convert_to(ticket, 'UTF8')), 'hex'));
  insert into t(name, ok, got) values ('ticket works once', r->>'error' = 'invalid', r::text);
  update public.server_player_tickets set created_at = now() - interval '2 minutes', expires_at = now() - interval '1 minute' where account_id = p;
  r := public.server_agent_verify_player(tb, encode(sha256(convert_to(ticket2, 'UTF8')), 'hex'));
  insert into t(name, ok, got) values ('expired ticket: invalid', r->>'error' = 'invalid', r::text);
  for i in 1..10 loop perform public.sixm_server_ticket(sa); end loop;
  insert into t(name, ok, got) values ('eleventh ticket in a minute: refused', public.sixm_server_ticket(sa) is null, '');
  perform set_config('request.jwt.claims', '', true);

  -- players: only verified accounts count
  update public.server_status set heartbeat_at = now() - interval '10 seconds' where server_id = sa;
  r := public.server_agent_heartbeat(ta, 'A', '203.0.113.5:30121', 2, 0, 32, 30, '[]',
    jsonb_build_array(jsonb_build_object('account_id', p, 'roster_id', 1, 'ping', 33), jsonb_build_object('account_id', z, 'roster_id', 2, 'ping', -1), jsonb_build_object('account_id', 'junk')));
  insert into t(name, ok, got) values ('only the verified player is accepted', (r->>'players_accepted')::int = 1 and (select count(*) = 1 and bool_and(account_id = p and online and ping = 33) from public.server_players where server_id = sa), r::text);
  insert into t(name, ok, got) values ('other server has no players', not exists (select 1 from public.server_players where server_id = sb), '');

  -- access and staff
  insert into t(name, ok, got) values ('owner holds everything', public.server_access(o, sa) @> array['owner', 'staff', 'kick'], '');
  insert into t(name, ok, got) values ('stranger, other owner and platform admin have no access', public.server_access(z, sa) is null and public.server_access(o2, sa) is null and public.server_access(adm, sa) is null and public.server_access(null, sa) is null, '');
  r := public.server_staff_action(z, sa, 'invite', null, 'zS' || sfx, array['players']);
  insert into t(name, ok, got) values ('stranger cannot invite', r->>'error' = 'forbidden', r::text);
  r := public.server_staff_action(adm, sa, 'invite', null, 'zS' || sfx, array['players']);
  insert into t(name, ok, got) values ('platform admin cannot invite', r->>'error' = 'forbidden', r::text);
  r := public.server_staff_action(o, sa, 'invite', null, 'nobody' || sfx, array['players']);
  insert into t(name, ok, got) values ('unknown name: not found', r->>'error' = 'not_found', r::text);
  r := public.server_staff_action(o, sa, 'invite', null, 'zO' || sfx, array['players']);
  insert into t(name, ok, got) values ('inviting yourself: refused', r->>'error' = 'self', r::text);
  r := public.server_staff_action(o, sa, 'invite', null, 'zS' || sfx, array[]::text[]);
  r2 := public.server_staff_action(o, sa, 'invite', null, 'zS' || sfx, array['players', 'root']);
  insert into t(name, ok, got) values ('empty or unknown permissions: invalid', r->>'error' = 'invalid' and r2->>'error' = 'invalid', r::text || r2::text);
  r := public.server_staff_action(o, sa, 'invite', null, upper('zS' || sfx), array['players', 'announce', 'players']);
  insert into t(name, ok, got) values ('owner invites by name, any letter case', (r->>'ok')::boolean and (select permissions = array['announce', 'players'] and status = 'invited' from public.server_staff where server_id = sa and account_id = s), r::text);
  r := public.server_staff_action(o, sa, 'invite', null, 'zS' || sfx, array['players']);
  insert into t(name, ok, got) values ('second invitation: exists', r->>'error' = 'exists', r::text);
  insert into t(name, ok, got) values ('invited is not yet staff', public.server_access(s, sa) is null, '');
  r := public.server_staff_action(z, sa, 'accept', null, null, null);
  insert into t(name, ok, got) values ('accepting without an invitation: refused', r->>'error' = 'not_found', r::text);
  r := public.server_staff_action(s, sa, 'accept', null, null, null);
  acc := public.server_access(s, sa);
  insert into t(name, ok, got) values ('accepted staff get exactly their permissions', (r->>'ok')::boolean and acc = array['announce', 'players'], acc::text);
  insert into t(name, ok, got) values ('staff of A have nothing on B', public.server_access(s, sb) is null, '');
  r := public.server_staff_action(s, sa, 'invite', null, 'zZ' || sfx, array['players']);
  insert into t(name, ok, got) values ('staff without the permission cannot invite', r->>'error' = 'forbidden', r::text);
  perform public.server_staff_action(o, sa, 'invite', null, 'zM' || sfx, array['staff', 'players']);
  perform public.server_staff_action(m, sa, 'accept', null, null, null);
  r := public.server_staff_action(m, sa, 'invite', null, 'zZ' || sfx, array['staff']);
  r2 := public.server_staff_action(m, sa, 'invite', null, 'zZ' || sfx, array['announce']);
  insert into t(name, ok, got) values ('manager cannot grant staff management or what they lack', r->>'error' = 'forbidden' and r2->>'error' = 'forbidden', r::text || r2::text);
  r := public.server_staff_action(m, sa, 'invite', null, 'zZ' || sfx, array['players']);
  insert into t(name, ok, got) values ('manager grants what they hold', (r->>'ok')::boolean, r::text);
  r := public.server_staff_action(z, sa, 'remove', z, null, null);
  insert into t(name, ok, got) values ('invitee can decline', (r->>'ok')::boolean and not exists (select 1 from public.server_staff where server_id = sa and account_id = z), r::text);
  r := public.server_staff_action(m, sa, 'set', s, null, array['players']);
  insert into t(name, ok, got) values ('manager changes ordinary staff', (r->>'ok')::boolean and public.server_access(s, sa) = array['players'], r::text);
  perform public.server_staff_action(o, sa, 'set', s, null, array['staff', 'announce', 'players']);
  r := public.server_staff_action(m, sa, 'remove', s, null, null);
  r2 := public.server_staff_action(m, sa, 'set', s, null, array['players']);
  insert into t(name, ok, got) values ('manager cannot touch another manager', r->>'error' = 'forbidden' and r2->>'error' = 'forbidden', r::text || r2::text);
  perform public.server_staff_action(o, sa, 'set', s, null, array['announce', 'players']);
  r := public.server_staff_action(o, sa, 'remove', m, null, null);
  insert into t(name, ok, got) values ('removed staff lose access at once', (r->>'ok')::boolean and public.server_access(m, sa) is null, r::text);
  r := public.server_staff_action(o2, sa, 'remove', s, null, null);
  insert into t(name, ok, got) values ('another owner cannot remove staff', r->>'error' = 'forbidden' and public.server_access(s, sa) is not null, r::text);

  -- command queue: permission, connection and capability
  r := public.server_command_queue(z, sa, 'announce', '{"text":"hi"}');
  r2 := public.server_command_queue(adm, sa, 'announce', '{"text":"hi"}');
  insert into t(name, ok, got) values ('stranger and platform admin cannot queue', r->>'error' = 'forbidden' and r2->>'error' = 'forbidden', r::text || r2::text);
  r := public.server_command_queue(s, sa, 'kick', jsonb_build_object('account_id', p));
  insert into t(name, ok, got) values ('staff without kick permission: forbidden', r->>'error' = 'forbidden', r::text);
  r := public.server_command_queue(o, sa, 'kick', jsonb_build_object('account_id', p));
  insert into t(name, ok, got) values ('capability not reported: unsupported', r->>'error' = 'unsupported', r::text);
  r := public.server_command_queue(o, sa, 'restart', '{}');
  r2 := public.server_command_queue(o, sa, 'announce', '{"text":"   "}');
  insert into t(name, ok, got) values ('unknown action or empty text: invalid', r->>'error' = 'invalid' and r2->>'error' = 'invalid', r::text || r2::text);
  r := public.server_command_queue(o2, sb, 'announce', '{"text":"hi"}');
  insert into t(name, ok, got) values ('server that never reported: offline', r->>'error' = 'offline', r::text);
  r := public.server_command_queue(s, sa, 'announce', '{"text":" Restart at nine "}');
  k1 := (r->>'id')::uuid;
  insert into t(name, ok, got) values ('staff with permission queue an announcement', (r->>'ok')::boolean and (select payload = '{"text":"Restart at nine"}'::jsonb and requested_by = s from public.server_commands where id = k1), r::text);

  -- delivery and acknowledgement
  update public.server_status set heartbeat_at = now() - interval '10 seconds' where server_id in (sa, sb);
  r := public.server_agent_heartbeat(ta, 'A', '203.0.113.5:30121', 2, 0, 32, 30, '[]', '[]');
  insert into t(name, ok, got) values ('queued action is delivered', jsonb_array_length(r->'commands') = 1 and r->'commands'->0->>'id' = k1::text and r->'commands'->0->>'kind' = 'announce', r::text);
  insert into t(name, ok, got) values ('player not in the report goes offline', (select not online from public.server_players where server_id = sa and account_id = p), '');
  update public.server_status set heartbeat_at = now() - interval '10 seconds' where server_id = sa;
  r := public.server_agent_heartbeat(ta, 'A', '203.0.113.5:30121', 2, 0, 32, 30, '[]', '[]');
  insert into t(name, ok, got) values ('unconfirmed action is delivered again after a reconnect', jsonb_array_length(r->'commands') = 1 and (select deliveries = 2 from public.server_commands where id = k1), r::text);
  perform public.server_agent_register(vb, tb, '0.20.65', 1, array['status', 'announce']);
  r := public.server_agent_heartbeat(tb, 'B', null, 0, 0, 20, 30, '[]', '[]');
  insert into t(name, ok, got) values ('other server receives nothing', (r->>'ok')::boolean and r->'commands' = '[]'::jsonb, r::text);
  r := public.server_agent_ack(tb, k1, 'ok', '');
  insert into t(name, ok, got) values ('other server cannot confirm it', r->>'error' = 'not_found' and (select acked_at is null from public.server_commands where id = k1), r::text);
  r := public.server_agent_ack(ta, k1, 'done', '');
  insert into t(name, ok, got) values ('unknown result: invalid', r->>'error' = 'invalid', r::text);
  r := public.server_agent_ack(ta, k1, 'ok', 'shown');
  insert into t(name, ok, got) values ('first confirmation is recorded', (r->>'ok')::boolean and not (r->>'duplicate')::boolean, r::text);
  r := public.server_agent_ack(ta, k1, 'failed', 'again');
  insert into t(name, ok, got) values ('repeated confirmation changes nothing', (r->>'duplicate')::boolean and r->>'result' = 'ok' and (select result = 'ok' and detail = 'shown' from public.server_commands where id = k1), r::text);
  update public.server_status set heartbeat_at = now() - interval '10 seconds' where server_id = sa;
  r := public.server_agent_heartbeat(ta, 'A', '203.0.113.5:30121', 2, 0, 32, 30, '[]', '[]');
  insert into t(name, ok, got) values ('confirmed action is not delivered again', r->'commands' = '[]'::jsonb, r::text);
  k2 := (public.server_command_queue(o, sa, 'announce', '{"text":"late"}')->>'id')::uuid;
  update public.server_commands set created_at = now() - interval '10 minutes', expires_at = now() - interval '5 minutes' where id = k2;
  r := public.server_agent_ack(ta, k2, 'ok', '');
  insert into t(name, ok, got) values ('expired action cannot be confirmed', r->>'error' = 'expired', r::text);

  -- public list
  insert into t(name, ok, got) values ('private starter server is not listed', public.server_directory() @> '[]'::jsonb and not exists (select 1 from jsonb_array_elements(public.server_directory()) e where e->>'id' in (sa::text, sb::text)), '');
  update public.servers set visibility = 'public' where id in (sa, sb);
  insert into t(name, ok, got) values ('public without a listing plan is not listed', not exists (select 1 from jsonb_array_elements(public.server_directory()) e where e->>'id' in (sa::text, sb::text)), '');
  update public.servers set plan_id = 'creator' where id in (sa, sb);
  r := (select e from jsonb_array_elements(public.server_directory()) e where e->>'id' = sa::text);
  insert into t(name, ok, got) values ('public, listing plan and reporting: listed', r is not null and (r->>'capacity')::int = 32 and (r->>'players')::int = 2 and r->>'address' = '203.0.113.5:30121', r::text);
  insert into t(name, ok, got) values ('listing carries approved fields only', not (r ?| array['owner_id', 'license_hint', 'plan_id', 'seats', 'staff', 'roster']), r::text);
  insert into t(name, ok, got) values ('lookup by address name', jsonb_array_length(public.server_directory('st-a-' || sfx)) = 1 and jsonb_array_length(public.server_directory('missing-' || sfx)) = 0, '');
  update public.server_status set heartbeat_at = now() - interval '91 seconds' where server_id = sa;
  insert into t(name, ok, got) values ('stale report: delisted', jsonb_array_length(public.server_directory('st-a-' || sfx)) = 0, '');
  update public.server_status set heartbeat_at = now() - interval '10 seconds' where server_id = sa;
  update public.servers set visibility = 'private' where id = sa;
  insert into t(name, ok, got) values ('private again: delisted', jsonb_array_length(public.server_directory('st-a-' || sfx)) = 0, '');
  update public.servers set visibility = 'public' where id = sa;

  -- session expiry, replacement and revocation
  update public.server_agent_sessions set expires_at = now() - interval '1 second' where server_id = sa;
  r := public.server_agent_heartbeat(ta, 'A', null, 1, 0, 32, 30, '[]', '[]');
  insert into t(name, ok, got) values ('expired session: unauthorized and delisted', r->>'error' = 'unauthorized' and not public.server_online(sa) and jsonb_array_length(public.server_directory('st-a-' || sfx)) = 0, r::text);
  r := public.server_agent_register(va, ta2, '0.20.66', 1, array['status']);
  r2 := public.server_agent_heartbeat(ta, 'A', null, 1, 0, 32, 30, '[]', '[]');
  insert into t(name, ok, got) values ('new registration replaces the old session', (r->>'ok')::boolean and r2->>'error' = 'unauthorized' and public.server_agent_session(ta2) = sa, r2::text);
  update public.server_agent_sessions set revoked_at = now() where server_id = sa;
  insert into t(name, ok, got) values ('revoked session: unauthorized', public.server_agent_session(ta2) is null, '');
  perform public.server_agent_register(va, ta2, '0.20.66', 1, array['status']);
  insert into t(name, ok, got) values ('replacing the license by a stranger: refused', not public.server_license_rotate(z, sa, vc, 'cccc') and public.server_agent_session(ta2) = sa, '');
  perform public.server_license_rotate(o, sa, vc, 'cccc');
  insert into t(name, ok, got) values ('replacing the license ends the session', public.server_agent_session(ta2) is null and not exists (select 1 from public.server_agent_sessions where server_id = sa), '');
  r := public.server_agent_register(va, ta, '0.20.66', 1, array['status']);
  insert into t(name, ok, got) values ('old license no longer registers', r->>'error' = 'unauthorized', r::text);
  update public.server_agent_sessions set window_count = 12, window_start = now() where server_id = sb;
  r := public.server_agent_register(vb, tb, '0.20.65', 1, array['status']);
  insert into t(name, ok, got) values ('thirteenth registration in ten minutes: rate limit', r->>'error' = 'rate_limit', r::text);

  insert into t(name, ok, got) values ('activity is recorded per server', (select count(*) filter (where kind = 'agent_connected') >= 1 and count(*) filter (where kind = 'command_ok') = 1 and count(*) filter (where kind = 'license_replaced') = 1 and count(*) filter (where kind = 'staff_invited') = 3 from public.server_activity where server_id = sa)
    and not exists (select 1 from public.server_activity where server_id = sb and kind like 'staff%'), '');
  delete from public.profiles where user_id = s;
  insert into t(name, ok, got) values ('staff rows go with the account', not exists (select 1 from public.server_staff where account_id = s), '');
  delete from public.servers where id = sb;
  insert into t(name, ok, got) values ('server data goes with the server', not exists (select 1 from public.server_agent_sessions where server_id = sb) and not exists (select 1 from public.server_status where server_id = sb) and not exists (select 1 from public.server_activity where server_id = sb), '');

  -- what clients can reach
  insert into t(name, ok, got) values ('clients cannot reach any new table', (select bool_and(not has_table_privilege('authenticated', 'public.' || x, 'select,insert,update,delete') and not has_table_privilege('anon', 'public.' || x, 'select,insert,update,delete')) from unnest(tables) x), '');
  insert into t(name, ok, got) values ('rls on, no client rules', (select count(*) = 9 and bool_and(relrowsecurity) from pg_class where relnamespace = 'public'::regnamespace and relname = any (tables)) and not exists (select 1 from pg_policies where schemaname = 'public' and tablename = any (tables)), '');
  insert into t(name, ok, got) values ('agent and staff functions are server-only', (select bool_and(not has_function_privilege('authenticated', f, 'execute') and not has_function_privilege('anon', f, 'execute') and has_function_privilege('service_role', f, 'execute')) from unnest(fns) f)
    and not exists (select 1 from pg_proc pr, aclexplode(pr.proacl) x, unnest(fns) f where pr.oid = f::regprocedure and x.grantee = 0), '');
  insert into t(name, ok, got) values ('ticket function: signed-in members only', has_function_privilege('authenticated', 'public.sixm_server_ticket(uuid)', 'execute') and not has_function_privilege('anon', 'public.sixm_server_ticket(uuid)', 'execute'), '');
  insert into t(name, ok, got) values ('server list: readable by visitors', has_function_privilege('anon', 'public.server_directory(text)', 'execute'), '');
  insert into t(name, ok, got) values ('definer with empty search_path', (select bool_and(prosecdef and proconfig = array['search_path=""']) from pg_proc where oid = any (array(select f::regprocedure from unnest(fns || array['public.sixm_server_ticket(uuid)', 'public.server_directory(text)']) f))), '');
  insert into t(name, ok, got) values ('existing launcher functions untouched', (select count(*) = 7 from pg_proc where pronamespace = 'public'::regnamespace and proname in ('sixm_pair', 'sixm_reconnect', 'sixm_turn_gate', 'sixm_windows_update', 'sixm_friends', 'sixm_admin_issue', 'sixm_admin_redeem')), '');
  insert into t(name, ok, got) values ('profiles stay owner-only', (select count(*) = 1 and bool_and(cmd = 'SELECT') from pg_policies where schemaname = 'public' and tablename = 'profiles'), '');

  select 'pass=' || count(*) filter (where coalesce(t.ok, false)) || ' fail=' || count(*) filter (where not coalesce(t.ok, false)) || ' FAILED: ' || coalesce(string_agg(t.name || ' => ' || coalesce(t.got, ''), ' | ' order by t.id) filter (where not coalesce(t.ok, false)), 'none') into res from t;
  raise exception 'SERVER_AGENT_SELFTEST %', res;
end;
$t$;
