-- Rollback-only self-test for beta tickets, the Discord bonus, the welcome steps, the weighted draw and admin approval.
-- Synthetic accounts (@selftest.invalid) only. The pool is narrowed to them inside this transaction, so no real
-- account can be selected. It always ends with an exception that carries the results, so nothing is kept.
-- Run it as a migration; it must fail with BETA_DRAW_SELFTEST ... fail=0.
do $t$
#variable_conflict use_column
<<fixture>>
declare
  goals integer[] := array[0, 1, 4, 5, 6, 50, 73]; people uuid[] := '{}'; admin_id uuid := gen_random_uuid(); other_admin uuid := gen_random_uuid();
  approved uuid := gen_random_uuid(); denied uuid := gen_random_uuid(); waiting uuid := gen_random_uuid(); banned uuid := gen_random_uuid(); unconfirmed uuid := gen_random_uuid();
  zero uuid; one uuid; four uuid; g uuid; code text; codes text[] := '{}'; guild text; sfx text := replace(gen_random_uuid()::text, '-', '');
  r jsonb; r2 jsonb; p record; n integer := 0; k integer; draw1 uuid := gen_random_uuid(); draw2 uuid := gen_random_uuid(); ok boolean; res text; base_access text; v_total bigint;
  heavy uuid := gen_random_uuid(); light uuid; heavy_hits integer := 0; b record;
begin
  create temp table t (id serial, name text, ok boolean, got text) on commit drop;
  create temp table syn (user_id uuid primary key) on commit drop;
  update sixm_private.beta_bonus_settings set enabled = true; -- undone with everything else
  select string_agg(user_id::text || status || coalesce(decided_at::text, ''), ',' order by user_id) into base_access from public.tester_access;
  insert into public.discord_config (singleton, guild_id) values (true, '999999999999999999') on conflict do nothing;
  select guild_id into guild from public.discord_config where singleton;

  insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at, banned_until)
  select x.id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', x.n || sfx || '@selftest.invalid', x.c, x.b
  from (values (admin_id, 'adm', now(), null::timestamptz), (other_admin, 'adm2', now(), null), (approved, 'app', now(), null), (denied, 'den', now(), null),
    (waiting, 'wai', now(), null), (banned, 'ban', now(), now() + interval '1 day'), (unconfirmed, 'unc', null, null)) x(id, n, c, b);
  insert into public.user_roles (user_id, role) values (admin_id, 'admin'), (other_admin, 'admin');
  insert into public.tester_access (user_id, status, requested_at) values (approved, 'approved', now()), (denied, 'revoked', now()), (waiting, 'pending', now() - interval '3 days');
  insert into syn values (admin_id), (other_admin), (approved), (denied), (waiting), (banned), (unconfirmed);

  -- Entrants with 0, 1, 4, 5, 6, 50 and 73 qualified referrals, registered through their real links.
  for k in 1..array_length(goals, 1) loop
    g := gen_random_uuid(); people := people || g;
    insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at)
    values (g, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'p' || k || sfx || '@selftest.invalid', now());
    insert into syn values (g);
    perform set_config('request.jwt.claims', jsonb_build_object('sub', g, 'role', 'authenticated')::text, true);
    set local role authenticated; r := public.beta_tickets(); reset role;
    codes := codes || (r ->> 'code');
    for i in 1..goals[k] loop
      n := n + 1; g := gen_random_uuid();
      insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, email_confirmed_at)
      values (g, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'r' || n || sfx || '@selftest.invalid', jsonb_build_object('invite', lower(codes[k])), now());
      perform public.discord_link_save(g, '99999' || lpad(n::text, 13, '0'), guild, repeat('fixture', 5), true);
    end loop;
    r := public.beta_tickets();
    insert into t(name, ok, got) values (goals[k] || ' referrals = ' || (1 + goals[k]) || ' tickets',
      r - 'code' = jsonb_build_object('base', 1, 'qualified', goals[k], 'tickets', 1 + goals[k], 'complete', true, 'needs_name', true, 'needs_discord', true, 'awaiting_discord', 0, 'awaiting_email', 0, 'entered', true, 'selected', false), r::text);
    insert into t(name, ok, got) values (goals[k] || ' referrals: draw pool agrees, nobody is queued', (select tickets = 1 + goals[k] from sixm_private.beta_pool where user_id = people[k])
      and not exists (select 1 from public.tester_access where user_id = people[k]), '');
    insert into t(name, ok, got) values (goals[k] || ' referrals: same link on every call', r ->> 'code' = codes[k] and (select count(*) = 1 from public.invite_codes where user_id = people[k]), '');
  end loop;
  zero := people[1]; one := people[2]; four := people[3];

  -- Who is in the draw
  insert into t(name, ok, got) values ('an earlier pending request is kept and in the draw', (select tickets = 1 from sixm_private.beta_pool where user_id = waiting), '');
  insert into t(name, ok, got) values ('approved, denied, suspended, unconfirmed and admin accounts are not in the draw',
    not exists (select 1 from sixm_private.beta_pool where user_id in (approved, denied, banned, unconfirmed, admin_id, other_admin)), '');
  insert into t(name, ok, got) values ('existing accounts are included without opening the page', (select count(*) > 0 from sixm_private.beta_pool where user_id not in (select user_id from syn)) or not exists (select 1 from sixm_private.beta_accounts where user_id not in (select user_id from syn)), '');
  perform set_config('request.jwt.claims', jsonb_build_object('sub', unconfirmed, 'role', 'authenticated')::text, true);
  insert into t(name, ok, got) values ('unconfirmed email has no ticket', public.beta_tickets() is null, '');
  perform set_config('request.jwt.claims', jsonb_build_object('sub', banned, 'role', 'authenticated')::text, true);
  insert into t(name, ok, got) values ('suspended account has no ticket', public.beta_tickets() is null, '');

  -- Invalid and duplicate referrals, on the entrant with none
  perform set_config('request.jwt.claims', jsonb_build_object('sub', zero, 'role', 'authenticated')::text, true);
  g := gen_random_uuid();
  insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data)
  values (g, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'x1' || sfx || '@selftest.invalid', jsonb_build_object('invite', codes[1]));
  r := public.beta_tickets();
  insert into t(name, ok, got) values ('unconfirmed signup adds nothing, shown as waiting for email', r ->> 'tickets' = '1' and r ->> 'awaiting_email' = '1' and r ->> 'awaiting_discord' = '0', r::text);
  update auth.users set email_confirmed_at = now() where id = g;
  r := public.beta_tickets();
  insert into t(name, ok, got) values ('no Discord yet: base ticket stays, shown as waiting for Discord', r ->> 'tickets' = '1' and r ->> 'entered' = 'true' and r ->> 'awaiting_discord' = '1' and r ->> 'awaiting_email' = '0', r::text);
  perform public.discord_link_save(g, '88888' || lpad('1', 13, '0'), guild, repeat('fixture', 5), false);
  insert into t(name, ok, got) values ('connected but not a member adds nothing', public.beta_tickets() ->> 'tickets' = '1', '');
  insert into t(name, ok, got) values ('a Discord account used elsewhere is refused', public.discord_link_save(g, '99999' || lpad('1', 13, '0'), guild, repeat('fixture', 5), true) = 'already_linked' and public.beta_tickets() ->> 'tickets' = '1', '');
  perform public.discord_link_save(g, '88888' || lpad('1', 13, '0'), guild, repeat('fixture', 5), true);
  insert into t(name, ok, got) values ('verified member adds one', public.beta_tickets() ->> 'tickets' = '2', '');
  perform public.discord_link_save(g, '88888' || lpad('1', 13, '0'), guild, repeat('fixture', 5), true);
  insert into t(name, ok, got) values ('verifying twice still counts once', public.beta_tickets() ->> 'tickets' = '2', '');
  begin insert into public.invites (invited_id, inviter_id) values (g, one); ok := false; exception when unique_violation then ok := true; end;
  insert into t(name, ok, got) values ('one signup cannot credit two inviters', ok, '');
  begin insert into public.invites (invited_id, inviter_id) values (zero, zero); ok := false; exception when check_violation then ok := true; end;
  insert into t(name, ok, got) values ('no self referral', ok, '');
  update auth.users set banned_until = now() + interval '1 day' where id = g;
  insert into t(name, ok, got) values ('suspended referral stops counting', public.beta_tickets() ->> 'tickets' = '1' and public.beta_tickets() ->> 'awaiting_discord' = '0', '');
  update auth.users set banned_until = null where id = g;
  delete from public.discord_links where user_id = g;
  insert into t(name, ok, got) values ('disconnecting removes the extra ticket only', public.beta_tickets() ->> 'tickets' = '1' and public.beta_tickets() ->> 'entered' = 'true', '');
  insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data) values
    (gen_random_uuid(), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'b1' || sfx || '@selftest.invalid', '{"invite":"not a code"}'),
    (gen_random_uuid(), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'b2' || sfx || '@selftest.invalid', '{"invite":{"x":1}}'),
    (gen_random_uuid(), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'b3' || sfx || '@selftest.invalid', null);
  insert into t(name, ok, got) values ('bad codes never block a signup and record nothing', not exists (select 1 from public.invites i join auth.users u on u.id = i.invited_id where u.email like 'b_' || sfx || '@%'), '');
  insert into syn select id from auth.users where email like '%' || sfx || '@selftest.invalid' on conflict do nothing;

  -- From here only synthetic people with a stable set of tickets can be drawn.
  -- Everyone else counts as an admin inside this transaction, which leaves them out of the pool.
  insert into public.user_roles (user_id, role) select u.id, 'admin' from auth.users u
    where u.email is null or u.email !~ ('^(p[0-9]|wai|adm2?|app|den|ban|unc)' || sfx || '@') on conflict do nothing;
  select count(*), sum(tickets) into n, v_total from sixm_private.beta_pool;
  insert into t(name, ok, got) values ('synthetic pool: 8 entrants, 147 tickets', n = 8 and v_total = 147, n || '/' || v_total);

  -- Verified days ago, page never opened
  update public.discord_links set checked_at = now() - interval '9 days' where user_id in (select invited_id from public.invites where inviter_id = four);
  insert into t(name, ok, got) values ('verified referrals still count after 24 hours without a visit', (select tickets = 5 from sixm_private.beta_pool where user_id = four), '');
  r := public.beta_draw_run(admin_id, 1, draw1);
  insert into t(name, ok, got) values ('draw waits for old referrals to be checked', r = '{"ok":false,"error":"checks_due"}' and not exists (select 1 from public.beta_draws where id = draw1), r::text);
  insert into t(name, ok, got) values ('non-admin cannot claim checks', (select count(*) = 0 from public.beta_draw_recheck_claim(four, 10)), '');
  select count(*) into n from public.beta_draw_recheck_claim(admin_id, 3);
  insert into t(name, ok, got) values ('checks are claimed in batches', n = 3 and (public.beta_draw_overview(admin_id) ->> 'checks_due') = '1', '');
  select count(*) into n from public.beta_draw_recheck_claim(admin_id, 3);
  insert into t(name, ok, got) values ('the rest follows, then nothing is due', n = 1 and (public.beta_draw_overview(admin_id) ->> 'checks_due') = '0' and (select count(*) = 0 from public.beta_draw_recheck_claim(admin_id, 3)), '');
  insert into t(name, ok, got) values ('an unanswered check keeps the earned ticket', (select tickets = 5 from sixm_private.beta_pool where user_id = four), '');
  select invited_id into g from public.invites where inviter_id = four limit 1;
  perform public.discord_link_check(g, repeat('fixture', 5), repeat('fixture', 5), false);
  insert into t(name, ok, got) values ('a confirmed departure removes it', (select tickets = 4 from sixm_private.beta_pool where user_id = four), '');
  perform public.discord_link_check(g, repeat('fixture', 5), repeat('fixture', 5), true);

  -- Refused draws
  insert into t(name, ok, got) values ('non-admin cannot draw', public.beta_draw_run(four, 1, draw1) = '{"ok":false,"error":"forbidden"}' and public.beta_draw_run(null, 1, draw1) ->> 'error' = 'forbidden', '');
  insert into t(name, ok, got) values ('non-admin cannot see the overview', public.beta_draw_overview(four) is null, '');
  insert into t(name, ok, got) values ('winner count is bounded', public.beta_draw_run(admin_id, 0, draw1) ->> 'error' = 'invalid' and public.beta_draw_run(admin_id, 101, draw1) ->> 'error' = 'invalid' and public.beta_draw_run(admin_id, null, draw1) ->> 'error' = 'invalid', '');
  insert into t(name, ok, got) values ('more winners than entrants is refused and records nothing', public.beta_draw_run(admin_id, 9, draw1) ->> 'error' = 'too_many' and not exists (select 1 from public.beta_draws where id = draw1), '');

  -- A draw
  r := public.beta_draw_run(admin_id, 3, draw1);
  insert into t(name, ok, got) values ('draw records its totals and three winners', r ->> 'ok' = 'true' and r #>> '{draw,entrants}' = '8' and r #>> '{draw,tickets}' = '147' and jsonb_array_length(r #> '{draw,winners}') = 3, '');
  insert into t(name, ok, got) values ('every entrant and ticket count is on record', (select count(*) = 8 and sum(tickets) = 147 and max(tickets) = 74 from public.beta_draw_entries where draw_id = draw1), '');
  insert into t(name, ok, got) values ('recorded ticket numbers reproduce every selection', (
    select bool_and((select s.user_id from (select e.user_id, sum(e.tickets) over (order by e.user_id) upto from public.beta_draw_entries e where e.draw_id = draw1
        and not exists (select 1 from public.beta_draw_winners w2 where w2.draw_id = draw1 and w2.user_id = e.user_id and w2.position < w.position)) s
      where s.upto >= w.ticket_number order by s.upto limit 1) = w.user_id) from public.beta_draw_winners w where w.draw_id = draw1), '');
  insert into t(name, ok, got) values ('selected accounts wait for the admin; nobody gets access', (select count(*) = 3 and bool_and(a.status = 'pending' and a.decided_at is null) from public.beta_draw_winners w join public.tester_access a using (user_id) where w.draw_id = draw1), '');
  r2 := public.beta_draw_run(admin_id, 3, draw1);
  insert into t(name, ok, got) values ('a repeated request returns the same draw', r2 = r and (select count(*) = 3 from public.beta_draw_winners where draw_id = draw1), '');
  insert into t(name, ok, got) values ('another admin cannot reuse the request', public.beta_draw_run(other_admin, 3, draw1) ->> 'error' = 'invalid', '');
  insert into t(name, ok, got) values ('winners left the pool', not exists (select 1 from sixm_private.beta_pool p join public.beta_draw_winners w using (user_id)) and (select count(*) = 5 from sixm_private.beta_pool), '');
  r := public.beta_draw_run(other_admin, 5, draw2);
  insert into t(name, ok, got) values ('the next draw never repeats a winner', r ->> 'ok' = 'true' and (select count(distinct user_id) = 8 from public.beta_draw_winners where draw_id in (draw1, draw2)), '');
  insert into t(name, ok, got) values ('nobody left: refused', public.beta_draw_run(admin_id, 1, gen_random_uuid()) ->> 'error' = 'too_many', '');
  insert into t(name, ok, got) values ('draws hold a lock against a second draw and decisions', exists (select 1 from pg_locks where locktype = 'advisory' and pid = pg_backend_pid() and granted)
    and exists (select 1 from pg_locks where relation = 'public.tester_access'::regclass and mode = 'ShareRowExclusiveLock' and pid = pg_backend_pid()), '');
  perform set_config('request.jwt.claims', jsonb_build_object('sub', zero, 'role', 'authenticated')::text, true);
  r := public.beta_tickets();
  insert into t(name, ok, got) values ('a selected account sees it and keeps its link', r ->> 'selected' = 'true' and r ->> 'entered' = 'false' and r ->> 'code' = codes[1], r::text);
  insert into t(name, ok, got) values ('selection alone does not unlock the private build', not public.can_download_tester_build() and public.sixm_windows_update() is null, '');

  -- Admin decision, with no referral requirement
  insert into t(name, ok, got) values ('non-admin cannot approve', not public.beta_approve(zero, one) and not public.beta_approve(zero, null), '');
  ok := public.beta_approve(zero, admin_id);
  insert into t(name, ok, got) values ('an account with no referrals can be approved after selection', ok and public.can_download_tester_build(), '');
  insert into t(name, ok, got) values ('approving twice does nothing', not public.beta_approve(zero, admin_id), '');
  update public.tester_access set status = 'revoked' where user_id = one;
  insert into t(name, ok, got) values ('a denied winner cannot be approved or drawn again', not public.beta_approve(one, admin_id) and not exists (select 1 from sixm_private.beta_pool where user_id = one), '');
  update auth.users set banned_until = now() + interval '1 day' where id = four;
  insert into t(name, ok, got) values ('a winner suspended after the draw cannot be approved', not public.beta_approve(four, admin_id), '');
  insert into t(name, ok, got) values ('existing approval and denial unchanged', (select status from public.tester_access where user_id = approved) = 'approved' and (select status from public.tester_access where user_id = denied) = 'revoked', '');

  -- Discord bonus: 1 for the account, at most 1 for a verified membership, 1 per qualified referral
  insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at, created_at) values
    (heavy, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'p9' || sfx || '@selftest.invalid', now(), now());
  insert into syn values (heavy);
  perform set_config('request.jwt.claims', jsonb_build_object('sub', heavy, 'role', 'authenticated')::text, true);
  r := public.beta_account();
  insert into t(name, ok, got) values ('no name and no Discord: 1 ticket, in the draw', r ->> 'tickets' = '1' and r ->> 'bonus' = '0' and r ->> 'bonus_enabled' = 'true' and r ->> 'entered' = 'true' and r ->> 'needs_name' = 'true'
    and r ->> 'linked' = 'false' and (select tickets = 1 from sixm_private.beta_pool where user_id = heavy), r::text);
  perform public.discord_link_save(heavy, '77777' || lpad('1', 13, '0'), guild, repeat('fixture', 5), false);
  r := public.beta_account();
  insert into t(name, ok, got) values ('connected without being in the server: still 1', r ->> 'tickets' = '1' and r ->> 'linked' = 'true' and r ->> 'member' = 'false', r::text);
  perform public.discord_link_save(heavy, '77777' || lpad('1', 13, '0'), guild, repeat('fixture', 5), true);
  perform public.discord_link_save(heavy, '77777' || lpad('1', 13, '0'), guild, repeat('fixture', 5), true);
  r := public.beta_account();
  insert into t(name, ok, got) values ('verified member: 2, also when saved twice', r ->> 'tickets' = '2' and r ->> 'bonus' = '1' and (select count(*) = 1 and sum(tickets) = 2 from sixm_private.beta_pool where user_id = heavy), r::text);
  r2 := public.beta_tickets();
  insert into t(name, ok, got) values ('the previous page still gets its own answer, without the bonus', r2 ->> 'tickets' = '1' and r2 ->> 'base' = '1' and r2 ->> 'complete' = 'true' and r2 ->> 'needs_discord' = 'false' and not r2 ? 'bonus', r2::text);
  for i in 1..5 loop
    g := gen_random_uuid();
    insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data, email_confirmed_at)
    values (g, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 's' || i || sfx || '@selftest.invalid', jsonb_build_object('invite', r ->> 'code'), now());
    insert into syn values (g);
    insert into public.user_roles (user_id, role) values (g, 'admin'); -- a referral that stays out of the pool
    perform public.discord_link_save(g, '66666' || lpad(i::text, 13, '0'), guild, repeat('fixture', 5), true);
  end loop;
  r := public.beta_account();
  insert into t(name, ok, got) values ('Discord and 5 referrals: 7 on the page and in the draw', r ->> 'tickets' = '7' and r ->> 'base' = '1' and r ->> 'bonus' = '1' and r ->> 'qualified' = '5' and (select tickets = 7 from sixm_private.beta_pool where user_id = heavy)
    and (select tickets = 7 from public.admin_beta_tickets(array[heavy])), r::text);
  insert into t(name, ok, got) values ('its Discord account cannot give a second account the bonus', public.discord_link_save(g, '77777' || lpad('1', 13, '0'), guild, repeat('fixture', 5), true) = 'already_linked', '');
  update public.discord_links set checked_at = now() - interval '2 days' where user_id = heavy;
  insert into t(name, ok, got) values ('a bonus is checked before a draw', exists (select 1 from sixm_private.beta_checks_due where invited_id = heavy) and exists (select 1 from public.beta_draw_recheck_claim(admin_id, 20) c where c.user_id = heavy), '');
  insert into t(name, ok, got) values ('no answer from Discord keeps the bonus', public.beta_account() ->> 'tickets' = '7' and not exists (select 1 from sixm_private.beta_checks_due where invited_id = heavy), '');
  perform public.discord_link_check(heavy, repeat('fixture', 5), repeat('fixture', 5), false);
  insert into t(name, ok, got) values ('leaving the server pauses only the bonus', public.beta_account() ->> 'tickets' = '6' and (select tickets = 6 from sixm_private.beta_pool where user_id = heavy), '');
  perform public.discord_link_check(heavy, repeat('fixture', 5), repeat('fixture', 5), true);
  insert into t(name, ok, got) values ('returning brings the same bonus back', public.beta_account() ->> 'tickets' = '7', '');
  delete from public.discord_links where user_id = heavy;
  insert into t(name, ok, got) values ('disconnecting pauses only the bonus', public.beta_account() ->> 'tickets' = '6', '');
  perform public.discord_link_save(heavy, '77777' || lpad('1', 13, '0'), guild, repeat('fixture', 5), true);
  insert into t(name, ok, got) values ('reconnecting gives it back once', public.beta_account() ->> 'tickets' = '7', '');

  -- The switch
  insert into t(name, ok, got) values ('only an admin can switch the bonus', not public.beta_bonus_set(four, false) and not public.beta_bonus_set(null, false) and not public.beta_bonus_set(admin_id, null) and (select enabled from sixm_private.beta_bonus_settings), '');
  ok := public.beta_bonus_set(admin_id, false) and public.beta_bonus_set(admin_id, false);
  r := public.beta_account();
  update public.discord_links set checked_at = now() - interval '2 days', recheck_attempt_at = null where user_id = heavy;
  insert into t(name, ok, got) values ('off: no bonus for anyone, connection kept, change logged once', ok and r ->> 'tickets' = '6' and r ->> 'bonus_enabled' = 'false' and r ->> 'member' = 'true' and (select tickets = 6 from sixm_private.beta_pool where user_id = heavy)
    and not exists (select 1 from sixm_private.beta_checks_due where invited_id = heavy) and (public.beta_draw_overview(admin_id) ->> 'bonus_enabled') = 'false'
    and (select count(*) = 1 from public.admin_actions a where a.action = 'disable_discord_bonus' and a.admin_id = fixture.admin_id), r::text);
  ok := public.beta_bonus_set(admin_id, true);
  update public.discord_links set checked_at = now() where user_id = heavy;
  insert into t(name, ok, got) values ('on again: the bonus is back', ok and public.beta_account() ->> 'tickets' = '7', '');
  g := gen_random_uuid();
  r := public.beta_draw_run(admin_id, 1, g);
  insert into t(name, ok, got) values ('the draw records the same 7 tickets', r ->> 'ok' = 'true' and (select tickets = 7 from public.beta_draw_entries where draw_id = g and user_id = heavy)
    and (select count(*) = 1 from public.beta_draw_winners where draw_id = g and user_id = heavy and tickets = 7), r::text);
  select count(*) as n, sum(e.tickets) as total into b from public.beta_draw_entries e where e.draw_id = draw1;
  insert into t(name, ok, got) values ('earlier draws keep their recorded tickets', b.n = 8 and b.total = 147, b.n || '/' || b.total);
  insert into t(name, ok, got) values ('the retired signup rules cannot start', public.beta_signup_rules_start(admin_id) is null and not exists (select 1 from sixm_private.beta_signup_rules where started_by = fixture.admin_id), '');

  -- Welcome steps
  r := public.beta_account();
  insert into t(name, ok, got) values ('a new account starts at step 1', r -> 'onboarding' = '{"step": 1, "skipped": false}', r::text);
  ok := public.beta_onboarding_save(2, false, false);
  insert into t(name, ok, got) values ('it continues where it was', ok and public.beta_account() #>> '{onboarding,step}' = '2', '');
  insert into t(name, ok, got) values ('unknown steps are refused', not public.beta_onboarding_save(4, false, false) and not public.beta_onboarding_save(null, false, false), '');
  ok := public.beta_onboarding_save(3, true, true);
  insert into t(name, ok, got) values ('finished means shown once', ok and public.beta_account() -> 'onboarding' = 'null' and not public.beta_onboarding_save(1, false, false), '');
  update auth.users set created_at = (select starts_at from sixm_private.beta_onboarding_start) - interval '1 second' where id = zero;
  perform set_config('request.jwt.claims', jsonb_build_object('sub', zero, 'role', 'authenticated')::text, true);
  insert into t(name, ok, got) values ('an earlier account never gets the steps', public.beta_account() -> 'onboarding' = 'null' and not public.beta_onboarding_save(2, false, false), '');
  perform set_config('request.jwt.claims', jsonb_build_object('sub', unconfirmed, 'role', 'authenticated')::text, true);
  insert into t(name, ok, got) values ('an unconfirmed account has neither', public.beta_account() is null and not public.beta_onboarding_save(2, false, false), '');

  -- Weighting: one account with 9 tickets against one with 1, 4000 picks (expected 3600, 5 standard deviations = 95)
  g := gen_random_uuid(); heavy := gen_random_uuid(); light := gen_random_uuid();
  insert into public.beta_draws (id, admin_id, admin_email, winners, entrants, tickets) values (g, admin_id, 'x', 1, 2, 10);
  insert into public.beta_draw_entries values (g, heavy, 9), (g, light, 1);
  for i in 1..4000 loop select * into p from sixm_private.beta_pick(g); if p.picked = heavy then heavy_hits := heavy_hits + 1; end if; end loop;
  insert into t(name, ok, got) values ('selection follows ticket weight', heavy_hits between 3505 and 3695, heavy_hits::text);
  insert into t(name, ok, got) values ('ticket numbers stay in range and reach both ends', (select min(x) = 1 and max(x) = 7 and count(distinct x) = 7 from (select sixm_private.beta_random(7) x from generate_series(1, 2000)) s), '');

  -- Access
  insert into t(name, ok, got) values ('server-only functions', (select bool_and(not has_function_privilege('anon', f, 'execute') and not has_function_privilege('authenticated', f, 'execute') and has_function_privilege('service_role', f, 'execute'))
    from unnest(array['public.beta_draw_run(uuid,integer,uuid)', 'public.beta_draw_overview(uuid)', 'public.beta_draw_recheck_claim(uuid,integer)', 'public.beta_approve(uuid,uuid)', 'public.beta_signup_rules_start(uuid)', 'public.beta_bonus_set(uuid,boolean)', 'public.admin_beta_tickets(uuid[])']) f), '');
  insert into t(name, ok, got) values ('bonus, steps and role records are private', (select bool_and(not has_table_privilege('anon', x, 'select,insert,update,delete') and not has_table_privilege('authenticated', x, 'select,insert,update,delete') and not has_table_privilege('service_role', x, 'select,insert,update,delete'))
    from unnest(array['sixm_private.beta_bonus_settings', 'sixm_private.beta_onboarding_start', 'sixm_private.beta_onboarding', 'sixm_private.discord_role_sync', 'sixm_private.beta_ticket_parts', 'sixm_private.beta_pool', 'sixm_private.beta_checks_due']) x), '');
  insert into t(name, ok, got) values ('own status and steps: signed-in only', (select bool_and(has_function_privilege('authenticated', f, 'execute') and not has_function_privilege('anon', f, 'execute')) from unnest(array['public.beta_account()', 'public.beta_onboarding_save(integer,boolean,boolean)']) f), '');
  insert into t(name, ok, got) values ('own tickets: signed-in only', has_function_privilege('authenticated', 'public.beta_tickets()', 'execute') and not has_function_privilege('anon', 'public.beta_tickets()', 'execute'), '');
  insert into t(name, ok, got) values ('draw records: no client access, server cannot edit', (select bool_and(not has_table_privilege('anon', x, 'select,insert,update,delete') and not has_table_privilege('authenticated', x, 'select,insert,update,delete')
    and has_table_privilege('service_role', x, 'select') and not has_table_privilege('service_role', x, 'insert,update,delete') and (select relrowsecurity from pg_class where oid = x::regclass))
    from unnest(array['public.beta_draws', 'public.beta_draw_entries', 'public.beta_draw_winners']) x), '');
  insert into t(name, ok, got) values ('invite records stay private', (select bool_and(not has_table_privilege('anon', x, 'select,insert,update,delete') and not has_table_privilege('authenticated', x, 'select,insert,update,delete'))
    from unnest(array['public.invites', 'public.invite_codes']) x) and not has_table_privilege('authenticated', 'public.tester_access', 'insert,update,delete') and not has_function_privilege('authenticated', 'public.admin_invite_counts(uuid[])', 'execute'), '');
  insert into t(name, ok, got) values ('old five-person gate is gone', not exists (select 1 from pg_proc where proname in ('invite_enqueue', 'invite_required', 'invite_qualified', 'discord_beta_approve', 'discord_beta_candidates', 'invite_confirmed'))
    and not exists (select 1 from pg_trigger where tgname = 'sixm_invite_confirmed'), '');
  insert into t(name, ok, got) values ('real beta decisions untouched', base_access is not distinct from (select string_agg(user_id::text || status || coalesce(decided_at::text, ''), ',' order by user_id) from public.tester_access where user_id not in (select user_id from syn)), '');

  select 'pass=' || count(*) filter (where coalesce(t.ok, false)) || ' fail=' || count(*) filter (where not coalesce(t.ok, false)) || ' failed: '
    || coalesce(string_agg(t.name || ' => ' || coalesce(t.got, ''), ' | ' order by t.id) filter (where not coalesce(t.ok, false)), 'none') into res from t;
  raise exception 'BETA_DRAW_SELFTEST %', res;
end;
$t$;
