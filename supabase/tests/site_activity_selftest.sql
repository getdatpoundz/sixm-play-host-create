-- Rollback-only self-test for live visits and the activity log. Synthetic rows only; nothing is kept.
-- Run it as a migration; it must fail with SITE_ACTIVITY_SELFTEST ... fail=0.
do $t$
declare
  player uuid := gen_random_uuid(); v uuid := gen_random_uuid(); old uuid := gen_random_uuid(); mail text := gen_random_uuid()::text || '@selftest.invalid';
  guild text; valid boolean; res text; before integer;
begin
  create temp table t(name text, ok boolean) on commit drop;
  before := (public.admin_live_visits() ->> 'now')::integer;
  insert into sixm_private.site_visits (id, first_path, path, device, started_at, seen_at) values (old, '/', '/', 'Phone', now() - interval '8 days', now() - interval '8 days');
  perform public.site_visit_ping(v, '/', 'Phone', '', false);
  insert into t values ('a new visit is live', (public.admin_live_visits() ->> 'now')::integer = before + 1);
  insert into t values ('a visit older than seven days is removed', not exists (select 1 from sixm_private.site_visits where id = old));
  perform public.site_visit_ping(v, '/', 'Phone', '', false);
  perform public.site_visit_ping(v, '/account', 'Phone', '', false);
  insert into t values ('only a page change counts as a page', (select pages = 2 and path = '/account' and first_path = '/' and country is null from sixm_private.site_visits where id = v));
  update sixm_private.site_visits set seen_at = now() - interval '76 seconds' where id = v;
  insert into t values ('a silent visit is no longer live', (public.admin_live_visits() ->> 'now')::integer = before);
  perform public.site_visit_ping(v, '/account', 'Phone', '', false);
  insert into t values ('it is live again when it reports', (public.admin_live_visits() ->> 'now')::integer = before + 1);
  perform public.site_visit_ping(v, '/account', 'Phone', '', true);
  insert into t values ('leaving ends it at once', (public.admin_live_visits() ->> 'now')::integer = before);

  insert into auth.users(id, instance_id, aud, role, email, created_at, email_confirmed_at)
    values (player, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', mail, now(), now());
  select guild_id into guild from public.discord_config;
  perform public.discord_link_save(player, '9' || floor(random() * 1e16)::bigint, guild, repeat('x', 80), false);
  update public.discord_links set member = true where user_id = player;
  update public.discord_links set checked_at = now() where user_id = player;
  update public.discord_links set member = false where user_id = player;
  delete from public.discord_links where user_id = player;
  insert into t values ('each Discord change is logged once', (select array_agg(kind order by id) from sixm_private.discord_activity where user_id = player)
    = array['discord_connected', 'discord_joined', 'discord_left', 'discord_disconnected']);
  insert into t values ('the account events are listed', (select count(*) = 2 from public.admin_activity('accounts', 101, 0) where who = mail));
  insert into t values ('visits stay out of the full list', not exists (select 1 from public.admin_activity('all', 101, 0) where category = 'visits'));
  insert into t values ('visits have their own list', exists (select 1 from public.admin_activity('visits', 101, 0) where id = 'visit:' || v and who is null));

  valid := false;
  begin
    set local role authenticated;
    perform public.admin_activity('all', 1, 0);
  exception when insufficient_privilege then valid := true;
  end;
  reset role;
  insert into t values ('a member cannot read the log', valid);
  valid := false;
  begin
    set local role anon;
    perform public.admin_live_visits();
  exception when insufficient_privilege then valid := true;
  end;
  reset role;
  insert into t values ('a visitor cannot read visits', valid);
  select 'pass=' || count(*) filter (where coalesce(ok, false)) || ' fail=' || count(*) filter (where not coalesce(ok, false)) || ' failed=' || coalesce(string_agg(name, ', ') filter (where not coalesce(ok, false)), 'none') into res from t;
  raise exception 'SITE_ACTIVITY_SELFTEST %', res;
end $t$;
