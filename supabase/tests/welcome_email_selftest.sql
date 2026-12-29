-- Rollback-only self-test for the one-time welcome email. Synthetic accounts only; nothing is sent or kept.
-- Run it as a migration; it must fail with WELCOME_EMAIL_SELFTEST ... fail=0.
do $t$
declare
  fresh uuid := gen_random_uuid(); earlier uuid := gen_random_uuid(); waiting uuid := gen_random_uuid(); mail text := gen_random_uuid()::text || '@selftest.invalid';
  zone uuid := '00000000-0000-0000-0000-000000000000'; valid boolean; res text; i integer;
begin
  create temp table t(name text, ok boolean) on commit drop;
  delete from sixm_private.welcome_email_start;
  insert into auth.users(id, instance_id, aud, role, email, email_confirmed_at) values
    (fresh, zone, 'authenticated', 'authenticated', mail, now()),
    (earlier, zone, 'authenticated', 'authenticated', 'e' || mail, now() - interval '1 day'),
    (waiting, zone, 'authenticated', 'authenticated', 'w' || mail, null);
  insert into t values ('an account confirmed earlier gets nothing', public.welcome_email_claim(earlier) is null);
  insert into t values ('an unconfirmed account gets nothing', public.welcome_email_claim(waiting) is null);
  insert into t values ('neither leaves a note', not exists (select 1 from sixm_private.welcome_emails where user_id in (earlier, waiting)));
  insert into t values ('a new account is claimed with its own address', public.welcome_email_claim(fresh) = mail);
  insert into t values ('a second visit at the same time gets nothing', public.welcome_email_claim(fresh) is null);
  update sixm_private.welcome_emails set claimed_at = now() - interval '11 minutes' where user_id = fresh;
  insert into t values ('a failed send is tried again later', public.welcome_email_claim(fresh) = mail);
  perform public.welcome_email_done(fresh);
  update sixm_private.welcome_emails set claimed_at = now() - interval '1 day' where user_id = fresh;
  insert into t values ('never again once sent', public.welcome_email_claim(fresh) is null);
  update auth.users set email_confirmed_at = now() where id = waiting;
  for i in 1..5 loop
    perform public.welcome_email_claim(waiting);
    update sixm_private.welcome_emails set claimed_at = now() - interval '1 day' where user_id = waiting;
  end loop;
  insert into t values ('stops after five attempts', public.welcome_email_claim(waiting) is null);
  valid := false;
  begin
    set local role authenticated;
    perform public.welcome_email_claim(fresh);
  exception when insufficient_privilege then valid := true;
  end;
  reset role;
  insert into t values ('a member cannot ask for it', valid);
  delete from auth.users where id = fresh;
  insert into t values ('the note goes with the account', not exists (select 1 from sixm_private.welcome_emails where user_id = fresh));
  select 'pass=' || count(*) filter (where coalesce(ok, false)) || ' fail=' || count(*) filter (where not coalesce(ok, false)) || ' failed=' || coalesce(string_agg(name, ', ') filter (where not coalesce(ok, false)), 'none') into res from t;
  raise exception 'WELCOME_EMAIL_SELFTEST %', res;
end $t$;
