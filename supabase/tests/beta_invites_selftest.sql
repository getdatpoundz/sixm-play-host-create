-- Rollback-only self-test for beta invites: public.invite_progress, the two auth.users triggers and
-- public.admin_invite_counts. Synthetic accounts (@selftest.invalid) only; no real account is read or changed.
-- It always ends with an exception that carries the results, so nothing it writes is kept.
-- Run it as a migration; it must fail with BETA_INVITES_SELFTEST ... fail=0.
do $t$
#variable_conflict use_column
declare
  a uuid := gen_random_uuid(); z uuid := gen_random_uuid(); ids uuid[] := '{}'; g uuid;
  sfx text := substr(md5(random()::text || clock_timestamp()::text), 1, 10);
  r jsonb; code text; res text; v_ok boolean; i int; guild text;
begin
  create temp table t (id serial, name text, ok boolean, got text) on commit drop;

  r := public.invite_progress();
  insert into t(name, ok, got) values ('no session: null', r is null, r::text);

  insert into auth.users (id, instance_id, aud, role, email, email_confirmed_at)
  values (a, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'a' || sfx || '@selftest.invalid', now());
  insert into auth.users (id, instance_id, aud, role, email)
  values (z, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'z' || sfx || '@selftest.invalid');

  perform set_config('request.jwt.claims', jsonb_build_object('sub', z, 'role', 'authenticated')::text, true);
  r := public.invite_progress();
  insert into t(name, ok, got) values ('unconfirmed account: null', r is null, r::text);

  perform set_config('request.jwt.claims', jsonb_build_object('sub', a, 'role', 'authenticated')::text, true);
  set local role authenticated;
  r := public.invite_progress();
  reset role;
  code := r ->> 'code';
  insert into t(name, ok, got) values ('first call: code, 0 of 5', code ~ '^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$' and r - 'code' = '{"confirmed":0,"required":5}', r::text);
  r := public.invite_progress();
  insert into t(name, ok, got) values ('code is stable', r ->> 'code' = code and (select count(*) = 1 from public.invite_codes where user_id = a), r::text);

  for i in 1..6 loop
    g := gen_random_uuid(); ids := ids || g;
    insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data)
    values (g, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'g' || i || sfx || '@selftest.invalid', jsonb_build_object('invite', lower(code)));
  end loop;
  insert into t(name, ok, got) values ('signups with the code are recorded', (select count(*) = 6 from public.invites where inviter_id = a), '');
  r := public.invite_progress();
  insert into t(name, ok, got) values ('unconfirmed invites do not count', (r ->> 'confirmed')::int = 0 and not exists (select 1 from public.tester_access where user_id = a), r::text);

  -- wrong, unknown and missing codes never block a signup and record nothing
  g := gen_random_uuid();
  insert into auth.users (id, instance_id, aud, role, email, raw_user_meta_data) values
    (g, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'b1' || sfx || '@selftest.invalid', '{"invite":"not a code"}'),
    (gen_random_uuid(), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'b2' || sfx || '@selftest.invalid', '{"invite":"ZZZZZZZZ"}'),
    (gen_random_uuid(), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'b3' || sfx || '@selftest.invalid', '{"invite":{"x":1}}'),
    (gen_random_uuid(), '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'b4' || sfx || '@selftest.invalid', null);
  insert into t(name, ok, got) values ('bad codes: signup works, nothing recorded',
    (select count(*) = 4 from auth.users where email like 'b_' || sfx || '@selftest.invalid') and (select count(*) = 6 from public.invites where inviter_id = a) and not exists (select 1 from public.invites where invited_id = g), '');

  -- a code added to the profile after registration is ignored
  update auth.users set raw_user_meta_data = jsonb_build_object('invite', code) where id = g;
  insert into t(name, ok, got) values ('code added later is ignored', not exists (select 1 from public.invites where invited_id = g), '');

  update auth.users set email_confirmed_at = now() where id = any(ids[1:4]);
  insert into t(name, ok, got) values ('4 confirmed: not queued', sixm_private.invite_confirmed(a) = 4 and not exists (select 1 from public.tester_access where user_id = a), sixm_private.invite_confirmed(a)::text);
  update auth.users set email_confirmed_at = now() where id = ids[5];
  insert into t(name, ok, got) values ('5 email-only invites: not queued', not exists(select 1 from public.tester_access where user_id=a), '');
  insert into public.discord_config(singleton,guild_id) values(true,'999999999999999999') on conflict do nothing;
  select guild_id into guild from public.discord_config where singleton;
  for i in 1..5 loop
    insert into public.discord_links(user_id,discord_id,guild_id,tokens_cipher,member,checked_at)
    values(ids[i], '999999' || lpad(i::text,12,'0'), guild, repeat('fixture',5), true, clock_timestamp());
  end loop;
  perform sixm_private.invite_enqueue(a);
  insert into t(name, ok, got) values ('5 confirmed: queued as pending, not approved',
    (select status = 'pending' and requested_at is not null and decided_at is null from public.tester_access where user_id = a), (select status from public.tester_access where user_id = a));
  insert into t(name, ok, got) values ('queued account still cannot download',
    not exists (select 1 from public.tester_access where user_id = a and status = 'approved'), '');

  -- an admin decision is never overwritten by later invites
  update public.tester_access set status = 'revoked' where user_id = a;
  update auth.users set email_confirmed_at = now() where id = ids[6];
  r := public.invite_progress();
  insert into t(name, ok, got) values ('denied stays denied', (select status = 'revoked' from public.tester_access where user_id = a) and (r ->> 'confirmed')::int = 6, r::text);

  insert into t(name, ok, got) values ('admin counts', (select confirmed = 6 and total = 6 from public.admin_invite_counts(array[a, z])) and (select count(*) = 1 from public.admin_invite_counts(array[a, z])), '');

  v_ok := false;
  begin
    set local role anon;
    perform public.invite_progress();
  exception when insufficient_privilege then v_ok := true;
  end;
  reset role;
  insert into t(name, ok, got) values ('anon cannot call invite_progress', v_ok, '');
  insert into t(name, ok, got) values ('execute grants',
    has_function_privilege('authenticated', 'public.invite_progress()', 'execute') and not has_function_privilege('anon', 'public.invite_progress()', 'execute')
    and not has_function_privilege('authenticated', 'public.admin_invite_counts(uuid[])', 'execute') and not has_function_privilege('anon', 'public.admin_invite_counts(uuid[])', 'execute')
    and not has_function_privilege('authenticated', 'public.invite_capture()', 'execute') and not has_function_privilege('authenticated', 'public.invite_confirmed()', 'execute')
    and not has_function_privilege('authenticated', 'sixm_private.invite_enqueue(uuid)', 'execute'), '');
  insert into t(name, ok, got) values ('no direct table access',
    not has_table_privilege('authenticated', 'public.invites', 'select,insert,update,delete') and not has_table_privilege('anon', 'public.invites', 'select,insert,update,delete')
    and not has_table_privilege('authenticated', 'public.invite_codes', 'select,insert,update,delete') and not has_table_privilege('anon', 'public.invite_codes', 'select,insert,update,delete')
    and (select bool_and(relrowsecurity) from pg_class where oid in ('public.invites'::regclass, 'public.invite_codes'::regclass))
    and not has_table_privilege('authenticated', 'public.tester_access', 'insert,update,delete'), '');

  select 'pass=' || count(*) filter (where coalesce(t.ok, false)) || ' fail=' || count(*) filter (where not coalesce(t.ok, false)) || ' FAILED: ' || coalesce(string_agg(t.name || ' => ' || coalesce(t.got, ''), ' | ' order by t.id) filter (where not coalesce(t.ok, false)), 'none') into res from t;
  raise exception 'BETA_INVITES_SELFTEST %', res;
end;
$t$;
