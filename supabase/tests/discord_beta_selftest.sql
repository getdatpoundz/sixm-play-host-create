-- Synthetic accounts only. The final exception deliberately rolls the entire test back.
-- Run through the migration tool; DISCORD_BETA_SELFTEST ... fail=0 is the expected result.
do $test$
declare
  inviter uuid := gen_random_uuid(); admin_id uuid := gen_random_uuid(); ids uuid[] := '{}';
  uid uuid; guild text; code text; i integer; r jsonb; since_time timestamptz; valid boolean;
  sfx text := replace(gen_random_uuid()::text,'-',''); result text;
  inv2 uuid := gen_random_uuid(); inv3 uuid := gen_random_uuid(); ids2 uuid[] := '{}'; ids3 uuid[] := '{}'; claimed uuid[]; n integer;
begin
  create temp table discord_test(name text,ok boolean) on commit drop;
  insert into auth.users(id,instance_id,aud,role,email,email_confirmed_at) values
    (inviter,'00000000-0000-0000-0000-000000000000','authenticated','authenticated',sfx||'i@selftest.invalid',now()),
    (admin_id,'00000000-0000-0000-0000-000000000000','authenticated','authenticated',sfx||'a@selftest.invalid',now());
  insert into public.user_roles(user_id,role) values(admin_id,'admin');
  perform set_config('request.jwt.claims',jsonb_build_object('sub',inviter,'role','authenticated')::text,true);
  r := public.discord_invite_progress(); code := r->>'code';
  insert into discord_test values('new caller sees own counts only',r-'code'='{"confirmed":0,"qualified":0,"recheck":0,"required":5}'::jsonb);
  insert into public.discord_config(singleton,guild_id) values(true,'999999999999999999') on conflict do nothing;
  select guild_id into guild from public.discord_config where singleton;
  for i in 1..6 loop
    uid := gen_random_uuid(); ids := array_append(ids,uid);
    insert into auth.users(id,instance_id,aud,role,email,raw_user_meta_data,email_confirmed_at)
    values(uid,'00000000-0000-0000-0000-000000000000','authenticated','authenticated',sfx||i||'@selftest.invalid',jsonb_build_object('invite',code),case when i<=5 then now() else null end);
  end loop;
  insert into discord_test values('five email confirmations without Discord never queue',sixm_private.invite_confirmed(inviter)=5 and sixm_private.invite_qualified(inviter)=0 and not exists(select 1 from public.tester_access where user_id=inviter));
  for i in 1..4 loop
    r := to_jsonb(public.discord_link_save(ids[i],'99999'||lpad(i::text,13,'0'),guild,repeat('fixture',5),true));
  end loop;
  insert into discord_test values('four qualified are not enough',sixm_private.invite_qualified(inviter)=4 and not exists(select 1 from public.tester_access where user_id=inviter));
  perform public.discord_link_save(ids[5],'99999'||lpad('5',13,'0'),guild,repeat('fixture',5),false);
  insert into discord_test values('email plus missing membership does not count',sixm_private.invite_qualified(inviter)=4);
  perform public.discord_link_save(ids[6],'99999'||lpad('6',13,'0'),guild,repeat('fixture',5),true);
  insert into discord_test values('Discord without email does not count',sixm_private.invite_qualified(inviter)=4);
  update auth.users set email_confirmed_at=now() where id=ids[6];
  insert into discord_test values('Discord then email queues at five',sixm_private.invite_qualified(inviter)=5 and exists(select 1 from public.tester_access where user_id=inviter and status='pending' and decided_at is null));
  insert into discord_test values('five never automatically approve',not exists(select 1 from public.tester_access where user_id=inviter and status='approved'));
  r := public.discord_invite_progress();
  insert into discord_test values('email count preserved separately',r->>'confirmed'='6' and r->>'qualified'='5');
  insert into discord_test values('admin aggregate matches qualified count',(select qualified=5 from public.admin_qualified_invites(array[inviter])));
  insert into discord_test values('one Discord identity cannot be reused',public.discord_link_save(ids[5],'99999'||lpad('1',13,'0'),guild,repeat('fixture',5),true)='already_linked');
  insert into discord_test values('failed duplicate save preserves existing state',(select not member from public.discord_links where user_id=ids[5]));
  insert into discord_test values('bad guild rejected',public.discord_link_save(ids[5],'99999'||lpad('5',13,'0'),'111111111111111111',repeat('fixture',5),true)='invalid');
  update public.discord_links set checked_at=now()-interval '25 hours' where user_id=ids[1];
  insert into discord_test values('expired checks no longer qualify',sixm_private.invite_qualified(inviter)=4);
  update public.discord_links set checked_at=clock_timestamp(),member=false where user_id=ids[1];
  insert into discord_test values('confirmed departure removes qualification',sixm_private.invite_qualified(inviter)=4);
  delete from public.discord_links where user_id=ids[2];
  insert into discord_test values('disconnect removes qualification',sixm_private.invite_qualified(inviter)=3);
  perform public.discord_link_save(ids[2],'99999'||lpad('2',13,'0'),guild,repeat('fixture',5),true);
  perform public.discord_link_save(ids[1],'99999'||lpad('1',13,'0'),guild,repeat('fixture',5),true);
  insert into discord_test values('email then Discord qualifies too',sixm_private.invite_qualified(inviter)=5);
  update public.tester_access set status='revoked' where user_id=inviter;
  perform sixm_private.invite_enqueue(inviter);
  insert into discord_test values('denial is never overwritten',(select status='revoked' from public.tester_access where user_id=inviter));
  update public.tester_access set status='pending' where user_id=inviter;
  since_time := clock_timestamp();
  insert into discord_test values('cached checks cannot approve',not public.discord_beta_approve(inviter,admin_id,since_time));
  update public.discord_links set checked_at=clock_timestamp() where user_id=any(ids);
  insert into discord_test values('non-admin cannot approve',not public.discord_beta_approve(inviter,ids[1],since_time));
  perform set_config('request.jwt.claims',jsonb_build_object('sub',admin_id,'role','authenticated')::text,true);
  insert into discord_test values('old approval window rejected',not public.discord_beta_approve(inviter,admin_id,clock_timestamp()-interval '3 minutes'));
  insert into discord_test values('fresh five plus admin approve once',public.discord_beta_approve(inviter,admin_id,since_time));
  insert into discord_test values('approved request cannot be approved again',not public.discord_beta_approve(inviter,admin_id,since_time));
  delete from public.discord_links where user_id=ids[1];
  insert into discord_test values('existing approval retained after membership changes',(select status='approved' from public.tester_access where user_id=inviter));
  insert into discord_test values('concurrent stale token update rejected',not public.discord_link_check(ids[2],repeat('wrong',5),repeat('fixture',6),false));
  insert into discord_test values('stale update preserves membership',(select member from public.discord_links where user_id=ids[2]));

  -- Invites collected over several days: stale checks give no credit until the server re-checks them.
  insert into auth.users(id,instance_id,aud,role,email,email_confirmed_at) values
    (inv2,'00000000-0000-0000-0000-000000000000','authenticated','authenticated',sfx||'j@selftest.invalid',now()),
    (inv3,'00000000-0000-0000-0000-000000000000','authenticated','authenticated',sfx||'k@selftest.invalid',now());
  perform set_config('request.jwt.claims',jsonb_build_object('sub',inv2,'role','authenticated')::text,true);
  code := public.discord_invite_progress()->>'code';
  for i in 1..6 loop
    uid := gen_random_uuid(); ids2 := array_append(ids2,uid);
    insert into auth.users(id,instance_id,aud,role,email,raw_user_meta_data,email_confirmed_at)
    values(uid,'00000000-0000-0000-0000-000000000000','authenticated','authenticated',sfx||'j'||i||'@selftest.invalid',jsonb_build_object('invite',code),now());
  end loop;
  for i in 1..5 loop
    perform public.discord_link_save(ids2[i],'88888'||lpad(i::text,13,'0'),guild,repeat('fixture',5),true);
    update public.discord_links set checked_at=now()-make_interval(days=>5-i, hours=>case when i<5 then 1 else 0 end) where user_id=ids2[i];
  end loop;
  r := public.discord_invite_progress();
  insert into discord_test values('five spread over days: only the fresh check counts before re-check',r->>'qualified'='1' and r->>'recheck'='4' and not exists(select 1 from public.tester_access where user_id=inv2));
  select array_agg(c.user_id),count(*) into claimed,n from public.discord_invite_recheck_claim(inv2) c;
  insert into discord_test values('stale verified invitees are claimed for re-check',n=4 and not ids2[5]=any(claimed) and (select count(*)=4 from public.discord_links where user_id=any(ids2) and recheck_attempt_at is not null));
  insert into discord_test values('claim alone gives no credit',sixm_private.invite_qualified(inv2)=1);
  insert into discord_test values('inviter cooldown blocks an immediate second batch',(select count(*)=0 from public.discord_invite_recheck_claim(inv2)));
  -- ids2[1]: temporary Discord failure (nothing written). ids2[2..4]: confirmed again.
  for i in 2..4 loop perform public.discord_link_check(ids2[i],repeat('fixture',5),repeat('fixture',5),true); end loop;
  insert into discord_test values('temporary failure gives no credit and does not block others',sixm_private.invite_qualified(inv2)=4 and not exists(select 1 from public.tester_access where user_id=inv2));
  update sixm_private.invite_recheck set last_at=now()-interval '6 minutes' where user_id=inv2;
  insert into discord_test values('a failing connection is not retried straight away',(select count(*)=0 from public.discord_invite_recheck_claim(inv2)));
  perform public.discord_link_save(ids2[6],'88888'||lpad('6',13,'0'),guild,repeat('fixture',5),true);
  delete from public.tester_access where user_id=inv2;
  update public.discord_links set checked_at=now()-interval '2 days' where user_id=ids2[6];
  update sixm_private.invite_recheck set last_at=now()-interval '6 minutes' where user_id=inv2;
  select array_agg(c.user_id),count(*) into claimed,n from public.discord_invite_recheck_claim(inv2) c;
  insert into discord_test values('reserve invitee is tried instead of the failing one',n=1 and claimed[1]=ids2[6]);
  perform public.discord_link_check(ids2[6],repeat('fixture',5),repeat('fixture',5),true);
  insert into discord_test values('five collected over several days queue as pending',sixm_private.invite_qualified(inv2)=5 and exists(select 1 from public.tester_access where user_id=inv2 and status='pending' and decided_at is null));
  update public.discord_links set recheck_attempt_at=now()-interval '2 hours' where user_id=ids2[1];
  update sixm_private.invite_recheck set last_at=now()-interval '6 minutes' where user_id=inv2;
  update public.discord_links set checked_at=now()-interval '2 days' where user_id=any(ids2);
  insert into discord_test values('accounts already queued are not re-checked',(select count(*)=0 from public.discord_invite_recheck_claim(inv2)));
  update public.tester_access set status='revoked' where user_id=inv2;
  insert into discord_test values('a denial stays and triggers no re-checks',(select count(*)=0 from public.discord_invite_recheck_claim(inv2)) and (select status='revoked' from public.tester_access where user_id=inv2));

  perform set_config('request.jwt.claims',jsonb_build_object('sub',inv3,'role','authenticated')::text,true);
  code := public.discord_invite_progress()->>'code';
  for i in 1..5 loop
    uid := gen_random_uuid(); ids3 := array_append(ids3,uid);
    insert into auth.users(id,instance_id,aud,role,email,raw_user_meta_data,email_confirmed_at)
    values(uid,'00000000-0000-0000-0000-000000000000','authenticated','authenticated',sfx||'k'||i||'@selftest.invalid',jsonb_build_object('invite',code),now());
  end loop;
  for i in 1..4 loop
    perform public.discord_link_save(ids3[i],'77777'||lpad(i::text,13,'0'),guild,repeat('fixture',5),true);
    update public.discord_links set checked_at=now()-make_interval(days=>i+1) where user_id=ids3[i];
  end loop;
  insert into discord_test values('fewer than five possible: no re-checks, no cooldown used',(select count(*)=0 from public.discord_invite_recheck_claim(inv3)) and not exists(select 1 from sixm_private.invite_recheck where user_id=inv3) and not exists(select 1 from public.tester_access where user_id=inv3));
  perform public.discord_link_save(ids3[5],'77777'||lpad('5',13,'0'),guild,repeat('fixture',5),true);
  update public.discord_links set checked_at=now()-interval '26 hours' where user_id=ids3[5];
  insert into discord_test values('five stale invitees are all claimed',(select count(*)=5 from public.discord_invite_recheck_claim(inv3)));
  for i in 1..4 loop perform public.discord_link_check(ids3[i],repeat('fixture',5),repeat('fixture',5),true); end loop;
  perform public.discord_link_check(ids3[5],repeat('fixture',5),repeat('fixture',5),false);
  insert into discord_test values('an invitee who left gives no credit',sixm_private.invite_qualified(inv3)=4 and not exists(select 1 from public.tester_access where user_id=inv3));
  update sixm_private.invite_recheck set last_at=now()-interval '6 minutes' where user_id=inv3;
  update public.discord_links set recheck_attempt_at=now()-interval '2 hours' where user_id=any(ids3);
  insert into discord_test values('an invitee who left is not re-checked automatically',(select count(*)=0 from public.discord_invite_recheck_claim(inv3)));
  delete from public.discord_links where user_id=ids3[1];
  r := public.discord_invite_progress();
  insert into discord_test values('disconnect removes credit and is never claimable',r->>'qualified'='3' and r->>'recheck'='0');
  insert into discord_test values('re-check claim is server-only',not has_function_privilege('authenticated','public.discord_invite_recheck_claim(uuid)','execute') and not has_function_privilege('anon','public.discord_invite_recheck_claim(uuid)','execute') and has_function_privilege('service_role','public.discord_invite_recheck_claim(uuid)','execute')
    and not has_table_privilege('authenticated','sixm_private.invite_recheck','select,insert,update,delete') and not has_table_privilege('service_role','sixm_private.invite_recheck','select,insert,update,delete')
    and (select relrowsecurity from pg_class where oid='sixm_private.invite_recheck'::regclass));
  delete from auth.users where id=inv3;
  insert into discord_test values('account deletion clears the re-check cooldown',not exists(select 1 from sixm_private.invite_recheck where user_id=inv3));

  insert into public.discord_oauth_states(state_hash,browser_hash,user_id,verifier_cipher,redirect_uri,return_path)
  values(repeat('a',64),repeat('b',64),inviter,repeat('fixture',5),'https://joinsixm.com/api/public/discord/callback','/tester');
  insert into discord_test values('wrong browser cannot consume state',public.discord_oauth_take(repeat('a',64),repeat('c',64)) is null);
  r := public.discord_oauth_take(repeat('a',64),repeat('b',64));
  insert into discord_test values('state bound to correct SIXM account',r->>'user_id'=inviter::text);
  insert into discord_test values('state consumed only once',public.discord_oauth_take(repeat('a',64),repeat('b',64)) is null);
  insert into public.discord_oauth_states(state_hash,browser_hash,user_id,verifier_cipher,redirect_uri,return_path,expires_at)
  values(repeat('d',64),repeat('b',64),inviter,repeat('fixture',5),'https://joinsixm.com/api/public/discord/callback','/tester',now()-interval '1 minute');
  insert into discord_test values('expired state rejected',public.discord_oauth_take(repeat('d',64),repeat('b',64)) is null);
  delete from auth.users where id=inviter;
  insert into discord_test values('account deletion clears OAuth state',not exists(select 1 from public.discord_oauth_states where user_id=inviter));
  delete from auth.users where id=ids[2];
  insert into discord_test values('account deletion clears Discord connection',not exists(select 1 from public.discord_links where user_id=ids[2]));

  insert into discord_test values('RLS enabled on new private records',(select bool_and(relrowsecurity) from pg_class where oid in ('public.discord_links'::regclass,'public.discord_config'::regclass,'public.discord_oauth_states'::regclass)));
  insert into discord_test values('no direct client access',not has_table_privilege('authenticated','public.discord_links','select,insert,update,delete') and not has_table_privilege('anon','public.discord_links','select,insert,update,delete') and not has_table_privilege('authenticated','public.discord_oauth_states','select,insert,update,delete'));
  insert into discord_test values('only caller progress is client-callable',has_function_privilege('authenticated','public.discord_invite_progress()','execute') and not has_function_privilege('anon','public.discord_invite_progress()','execute') and not has_function_privilege('authenticated','public.discord_link_save(uuid,text,text,text,boolean)','execute') and not has_function_privilege('authenticated','public.discord_oauth_take(text,text)','execute') and not has_function_privilege('authenticated','public.discord_beta_approve(uuid,uuid,timestamptz)','execute') and not has_function_privilege('authenticated','public.discord_beta_candidates(uuid,uuid)','execute'));
  valid := false;
  begin
    set local role authenticated;
    perform 1 from public.discord_links;
  exception when insufficient_privilege then valid:=true;
  end;
  reset role;
  insert into discord_test values('signed-in member cannot read private connections',valid);
  valid := false;
  begin
    set local role anon;
    perform public.discord_invite_progress();
  exception when insufficient_privilege then valid:=true;
  end;
  reset role;
  insert into discord_test values('signed-out cannot read progress',valid);
  select 'pass='||count(*) filter(where coalesce(ok,false))||' fail='||count(*) filter(where not coalesce(ok,false))||' failed='||coalesce(string_agg(name,', ') filter(where not coalesce(ok,false)),'none') into result from discord_test;
  raise exception 'DISCORD_BETA_SELFTEST %',result;
end
$test$;