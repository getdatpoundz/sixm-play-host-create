-- Synthetic accounts only. The final exception deliberately rolls the entire test back.
-- Run through the migration tool; DISCORD_BETA_SELFTEST ... fail=0 is the expected result.
do $test$
declare
  inviter uuid := gen_random_uuid(); ids uuid[] := '{}'; uid uuid; guild text; code text; i integer; n integer; claimed uuid[]; r jsonb; valid boolean;
  sfx text := replace(gen_random_uuid()::text,'-',''); result text; dc text;
begin
  create temp table discord_test(name text,ok boolean) on commit drop;
  insert into auth.users(id,instance_id,aud,role,email,email_confirmed_at) values
    (inviter,'00000000-0000-0000-0000-000000000000','authenticated','authenticated',sfx||'i@selftest.invalid',now());
  perform set_config('request.jwt.claims',jsonb_build_object('sub',inviter,'role','authenticated')::text,true);
  code := public.beta_tickets()->>'code';
  insert into public.discord_config(singleton,guild_id) values(true,'999999999999999999') on conflict do nothing;
  select guild_id into guild from public.discord_config where singleton;
  for i in 1..6 loop
    uid := gen_random_uuid(); ids := array_append(ids,uid);
    insert into auth.users(id,instance_id,aud,role,email,raw_user_meta_data,email_confirmed_at)
    values(uid,'00000000-0000-0000-0000-000000000000','authenticated','authenticated',sfx||i||'@selftest.invalid',jsonb_build_object('invite',code),case when i<=5 then now() else null end);
  end loop;
  for i in 1..4 loop perform public.discord_link_save(ids[i],'99999'||lpad(i::text,13,'0'),guild,repeat('fixture',5),true); end loop;
  perform public.discord_link_save(ids[5],'99999'||lpad('5',13,'0'),guild,repeat('fixture',5),false);
  insert into discord_test values('Discord before email does not count yet',public.discord_link_save(ids[6],'99999'||lpad('6',13,'0'),guild,repeat('fixture',5),true)='saved' and sixm_private.beta_referrals(inviter)=4);
  update auth.users set email_confirmed_at=now() where id=ids[6];
  insert into discord_test values('Discord then email counts, without queueing anyone',sixm_private.beta_referrals(inviter)=5 and not exists(select 1 from public.tester_access where user_id=inviter));
  insert into discord_test values('admin aggregate matches qualified count',(select qualified=5 from public.admin_qualified_invites(array[inviter])));
  insert into discord_test values('one Discord identity cannot be reused',public.discord_link_save(ids[5],'99999'||lpad('1',13,'0'),guild,repeat('fixture',5),true)='already_linked');
  insert into discord_test values('failed duplicate save preserves existing state',(select not member from public.discord_links where user_id=ids[5]));
  insert into discord_test values('bad guild rejected',public.discord_link_save(ids[5],'99999'||lpad('5',13,'0'),'111111111111111111',repeat('fixture',5),true)='invalid');
  insert into discord_test values('concurrent stale token update rejected',not public.discord_link_check(ids[2],repeat('wrong',5),repeat('fixture',6),false));
  insert into discord_test values('stale update preserves membership',(select member from public.discord_links where user_id=ids[2]));

  -- Opening the beta page refreshes a few older referrals; they count either way.
  insert into discord_test values('fresh referrals are not re-checked',(select count(*)=0 from public.discord_invite_recheck_claim(inviter)) and not exists(select 1 from sixm_private.invite_recheck where user_id=inviter));
  update public.discord_links set checked_at=now()-interval '2 days' where user_id=any(ids[1:2]);
  select array_agg(c.user_id),count(*) into claimed,n from public.discord_invite_recheck_claim(inviter) c;
  insert into discord_test values('two older referrals are claimed, with no minimum',n=2 and ids[1]=any(claimed) and ids[2]=any(claimed) and sixm_private.beta_referrals(inviter)=5);
  insert into discord_test values('cooldown blocks an immediate second batch',(select count(*)=0 from public.discord_invite_recheck_claim(inviter)));
  update sixm_private.invite_recheck set last_at=now()-interval '6 minutes' where user_id=inviter;
  insert into discord_test values('a failing connection is not retried straight away',(select count(*)=0 from public.discord_invite_recheck_claim(inviter)));
  perform public.discord_link_check(ids[1],repeat('fixture',5),repeat('fixture',5),false);
  insert into discord_test values('someone who left stops counting',sixm_private.beta_referrals(inviter)=4);
  -- Leaving, returning, disconnecting and reconnecting give the same credit back, never an extra one.
  perform public.discord_link_check(ids[1],repeat('fixture',5),repeat('fixture',5),true);
  perform public.discord_link_check(ids[1],repeat('fixture',5),repeat('fixture',5),true);
  insert into discord_test values('returning restores one credit, however often it is checked',sixm_private.beta_referrals(inviter)=5);
  delete from public.discord_links where user_id=ids[1];
  insert into discord_test values('disconnecting removes the credit',sixm_private.beta_referrals(inviter)=4);
  perform public.discord_link_save(ids[1],'99999'||lpad('1',13,'0'),guild,repeat('fixture',5),true);
  perform public.discord_link_save(ids[1],'99999'||lpad('1',13,'0'),guild,repeat('fixture',5),true);
  insert into discord_test values('reconnecting twice restores one credit',sixm_private.beta_referrals(inviter)=5 and public.beta_tickets()->>'tickets'='6');
  delete from public.discord_links where user_id=ids[1];
  perform public.discord_link_save(ids[5],'99999'||lpad('1',13,'0'),guild,repeat('fixture',5),true);
  insert into discord_test values('one Discord account never counts for two signups',public.discord_link_save(ids[1],'99999'||lpad('1',13,'0'),guild,repeat('fixture',5),true)='already_linked' and sixm_private.beta_referrals(inviter)=5);
  perform public.discord_link_save(ids[5],'99999'||lpad('5',13,'0'),guild,repeat('fixture',5),false);
  perform public.discord_link_save(ids[1],'99999'||lpad('1',13,'0'),guild,repeat('fixture',5),false);
  insert into discord_test values('re-check claim is server-only',not has_function_privilege('authenticated','public.discord_invite_recheck_claim(uuid)','execute') and not has_function_privilege('anon','public.discord_invite_recheck_claim(uuid)','execute') and has_function_privilege('service_role','public.discord_invite_recheck_claim(uuid)','execute')
    and not has_table_privilege('authenticated','sixm_private.invite_recheck','select,insert,update,delete') and (select relrowsecurity from pg_class where oid='sixm_private.invite_recheck'::regclass));
  r := public.discord_invite_progress();
  insert into discord_test values('previously published page still gets an answer',r->>'code'=code and r->>'qualified'='4' and r->>'confirmed'='6' and not exists(select 1 from public.tester_access where user_id=inviter));

  insert into public.discord_oauth_states(state_hash,browser_hash,user_id,verifier_cipher,redirect_uri,return_path)
  values(repeat('a',64),repeat('b',64),inviter,repeat('fixture',5),'https://joinsixm.com/api/public/discord/callback','/tester');
  insert into discord_test values('wrong browser cannot consume state',public.discord_oauth_take(repeat('a',64),repeat('c',64)) is null);
  r := public.discord_oauth_take(repeat('a',64),repeat('b',64));
  insert into discord_test values('state bound to correct SIXM account',r->>'user_id'=inviter::text);
  insert into discord_test values('state consumed only once',public.discord_oauth_take(repeat('a',64),repeat('b',64)) is null);
  insert into public.discord_oauth_states(state_hash,browser_hash,user_id,verifier_cipher,redirect_uri,return_path,expires_at)
  values(repeat('d',64),repeat('b',64),inviter,repeat('fixture',5),'https://joinsixm.com/api/public/discord/callback','/tester',now()-interval '1 minute');
  insert into discord_test values('expired state rejected',public.discord_oauth_take(repeat('d',64),repeat('b',64)) is null);
  insert into public.discord_oauth_states(state_hash,browser_hash,user_id,verifier_cipher,redirect_uri,return_path)
  values(repeat('e',64),repeat('b',64),inviter,repeat('fixture',5),'https://joinsixm.com/api/public/discord/callback','/welcome');
  insert into discord_test values('welcome page can be returned to',public.discord_oauth_take(repeat('e',64),repeat('b',64))->>'return_path'='/welcome');
  valid := false;
  begin
    insert into public.discord_oauth_states(state_hash,browser_hash,user_id,verifier_cipher,redirect_uri,return_path)
    values(repeat('f',64),repeat('b',64),inviter,repeat('fixture',5),'https://joinsixm.com/api/public/discord/callback','https://evil.example');
  exception when check_violation then valid:=true;
  end;
  insert into discord_test values('no other return address',valid);

  -- SIXM Verified role: what Discord should do, and only what it confirmed.
  uid := ids[3]; dc := '99999'||lpad('3',13,'0');
  insert into discord_test values('a verified member waits for the role, not verified yet',public.discord_role_state(uid)='pending');
  insert into discord_test values('a member without membership waits for nothing',public.discord_role_state(ids[5])='none' and not exists(select 1 from sixm_private.discord_role_sync where user_id=ids[5]));
  insert into discord_test values('the change is handed out once',(select count(*)=1 and bool_and(c.desired and c.discord_id=dc) from public.discord_role_claim(10,uid) c) and (select count(*)=0 from public.discord_role_claim(10,uid)));
  perform public.discord_role_settle(dc,true,'rate_limited',30);
  insert into discord_test values('a failure stays pending and waits before the next try',public.discord_role_state(uid)='pending' and (select count(*)=0 from public.discord_role_claim(10,uid)) and (select next_attempt_at>now()+interval '29 seconds' from sixm_private.discord_role_sync where discord_id=dc));
  update sixm_private.discord_role_sync set next_attempt_at=now()-interval '1 minute' where discord_id=dc;
  perform public.discord_role_claim(10,uid);
  perform public.discord_role_settle(dc,true,null,null);
  insert into discord_test values('confirmed by Discord: verified',public.discord_role_state(uid)='verified');
  perform public.discord_link_check(uid,repeat('fixture',5),repeat('fixture',5),true);
  insert into discord_test values('checking again asks for no second role',public.discord_role_state(uid)='verified' and (select count(*)=0 from public.discord_role_claim(10,uid)));
  perform public.discord_role_seen(uid,false);
  insert into discord_test values('left and returned between checks: given again',public.discord_role_state(uid)='pending' and (select count(*)=1 from public.discord_role_claim(10,uid)));
  perform public.discord_role_settle(dc,true,null,null);
  delete from public.discord_links where user_id=uid;
  insert into discord_test values('disconnecting asks for removal after the connection is gone',public.discord_role_state(uid)='none' and (select bool_and(not c.desired) and count(*)=1 from public.discord_role_claim(10,uid) c));
  perform public.discord_link_save(uid,dc,guild,repeat('fixture',5),true);
  perform public.discord_role_settle(dc,false,null,null);
  insert into discord_test values('a late removal answer never counts as the new role',public.discord_role_state(uid)='pending');
  delete from public.discord_links where user_id=uid;
  perform public.discord_role_claim(10,uid);
  perform public.discord_role_settle(dc,false,null,null);
  insert into discord_test values('a confirmed removal leaves no record',not exists(select 1 from sixm_private.discord_role_sync where discord_id=dc));
  perform public.discord_link_save(uid,dc,guild,repeat('fixture',5),true);
  delete from public.discord_links where user_id=uid;
  insert into discord_test values('a role that was never tried needs no removal',not exists(select 1 from sixm_private.discord_role_sync where discord_id=dc));
  -- Changing Discord account: one connection, at most one bonus, and the role follows.
  perform public.discord_link_save(uid,dc,guild,repeat('fixture',5),true);
  update public.discord_links set discord_name='wrong_one' where user_id=uid;
  perform public.discord_role_claim(10,uid);
  perform public.discord_role_settle(dc,true,null,null);
  perform public.discord_link_save(uid,dc,guild,repeat('fixture',5),true);
  insert into discord_test values('the same account keeps its name',(select discord_name='wrong_one' from public.discord_links where user_id=uid));
  perform public.discord_link_save(uid,'99999'||lpad('77',13,'0'),guild,repeat('fixture',5),true);
  insert into discord_test values('a change replaces the account and clears its name',(select count(*)=1 and bool_and(discord_name is null and discord_id='99999'||lpad('77',13,'0')) from public.discord_links where user_id=uid));
  insert into discord_test values('a change gives at most one bonus',(select count(*)=1 and max(bonus)<=1 from sixm_private.beta_ticket_parts where user_id=uid));
  insert into discord_test values('the role moves from the old account to the new',(select count(*)=2 and bool_and(c.desired=(c.discord_id<>dc)) from public.discord_role_claim(10,uid) c));
  delete from public.discord_links where user_id=uid;
  update public.discord_links set checked_at=now()-interval '2 days',recheck_attempt_at=null where user_id=ids[4];
  insert into discord_test values('the hourly check takes older members once',exists(select 1 from public.discord_sync_claim(20) c where c.user_id=ids[4]) and not exists(select 1 from public.discord_sync_claim(20) c where c.user_id=ids[4]));
  insert into discord_test values('role and check functions are server-only',(select bool_and(not has_function_privilege('anon',f,'execute') and not has_function_privilege('authenticated',f,'execute') and has_function_privilege('service_role',f,'execute'))
    from unnest(array['public.discord_role_claim(integer,uuid)','public.discord_role_settle(text,boolean,text,integer)','public.discord_role_seen(uuid,boolean)','public.discord_role_state(uuid)','public.discord_sync_claim(integer)']) f));
  delete from auth.users where id=inviter;
  insert into discord_test values('account deletion clears OAuth state',not exists(select 1 from public.discord_oauth_states where user_id=inviter));
  delete from auth.users where id=ids[2];
  insert into discord_test values('account deletion clears Discord connection',not exists(select 1 from public.discord_links where user_id=ids[2]));

  insert into discord_test values('RLS enabled on new private records',(select bool_and(relrowsecurity) from pg_class where oid in ('public.discord_links'::regclass,'public.discord_config'::regclass,'public.discord_oauth_states'::regclass)));
  insert into discord_test values('no direct client access',not has_table_privilege('authenticated','public.discord_links','select,insert,update,delete') and not has_table_privilege('anon','public.discord_links','select,insert,update,delete') and not has_table_privilege('authenticated','public.discord_oauth_states','select,insert,update,delete'));
  insert into discord_test values('only caller progress is client-callable',has_function_privilege('authenticated','public.discord_invite_progress()','execute') and not has_function_privilege('anon','public.discord_invite_progress()','execute') and not has_function_privilege('authenticated','public.discord_link_save(uuid,text,text,text,boolean)','execute') and not has_function_privilege('authenticated','public.discord_oauth_take(text,text)','execute'));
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