-- Rollback-only self-test for Discord status in the admin account list. Synthetic rows only; nothing is kept.
-- Run it as a migration; it must fail with ADMIN_DISCORD_SELFTEST ... fail=0.
do $t$
declare
  ids uuid[] := array[gen_random_uuid(), gen_random_uuid(), gen_random_uuid()]; tag text := gen_random_uuid()::text; guild text; i integer; res text;
begin
  create temp table t(name text, ok boolean) on commit drop;
  select guild_id into guild from public.discord_config;
  for i in 1..3 loop
    insert into auth.users(id, instance_id, aud, role, email, created_at)
      values (ids[i], '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', i || tag || '@selftest.invalid', now());
  end loop;
  perform public.discord_link_save(ids[1], '99999' || lpad('1', 13, '0'), guild, repeat('fixture', 5), true);
  perform public.discord_link_save(ids[2], '99999' || lpad('2', 13, '0'), guild, repeat('fixture', 5), false);
  update public.discord_links set discord_name = 'n' || left(tag, 20) where user_id = ids[2];
  insert into t
    select f.filter, (select array_agg(a.account_id order by a.account_id) from public.admin_list_accounts(tag, f.filter, 0, 50, 0) a)
      = (select array_agg(x order by x) from unnest(f.want) x)
    from (values ('discord_connected', ids[1:2]), ('discord_member', ids[1:1]), ('discord_outside', ids[2:2]), ('discord_none', ids[3:3]), ('all', ids)) f(filter, want);
  insert into t values ('found by Discord name', (select array_agg(account_id) from public.admin_list_accounts('N' || left(tag, 20), 'all', 0, 50, 0)) = ids[2:2]);
  insert into t values ('status rows', (select count(*) = 2 and bool_or(member) and not bool_and(member) from public.admin_discord_status(ids)));
  insert into t values ('members cannot call it', not has_function_privilege('authenticated', 'public.admin_discord_status(uuid[])', 'execute')
    and not has_function_privilege('anon', 'public.admin_discord_status(uuid[])', 'execute')
    and not has_function_privilege('authenticated', 'public.admin_list_accounts(text, text, integer, integer, integer)', 'execute'));
  select 'pass=' || count(*) filter (where coalesce(ok, false)) || ' fail=' || count(*) filter (where not coalesce(ok, false)) || ' failed=' || coalesce(string_agg(name, ', ') filter (where not coalesce(ok, false)), 'none') into res from t;
  raise exception 'ADMIN_DISCORD_SELFTEST %', res;
end $t$;
