create table public.discord_config (
 singleton boolean primary key default true check(singleton), guild_id text not null check(guild_id ~ '^[0-9]{17,20}$')
);
create table public.discord_links (
 user_id uuid primary key, discord_id text not null unique check(discord_id ~ '^[0-9]{17,20}$'),
 guild_id text not null check(guild_id ~ '^[0-9]{17,20}$'), tokens_cipher text not null check(length(tokens_cipher) between 20 and 8192),
 member boolean not null default false, checked_at timestamptz, updated_at timestamptz not null default now()
);
create table public.discord_oauth_states (
 state_hash text primary key check(state_hash ~ '^[0-9a-f]{64}$'), browser_hash text not null check(browser_hash ~ '^[0-9a-f]{64}$'),
 user_id uuid not null, verifier_cipher text not null check(length(verifier_cipher) between 20 and 4096),
 redirect_uri text not null check(length(redirect_uri) <= 512), return_path text not null check(return_path in ('/account','/tester')),
 expires_at timestamptz not null default (now() + interval '10 minutes')
);
create index discord_oauth_states_expiry on public.discord_oauth_states(expires_at);
create index discord_oauth_states_user on public.discord_oauth_states(user_id);
revoke all on public.discord_config, public.discord_links, public.discord_oauth_states from public, anon, authenticated;
grant all on public.discord_config, public.discord_links, public.discord_oauth_states to service_role;
alter table public.discord_config enable row level security;
alter table public.discord_links enable row level security;
alter table public.discord_oauth_states enable row level security;

create function public.discord_configure(_guild text) returns boolean language plpgsql security definer set search_path = '' as $$
begin
 if _guild is null or _guild !~ '^[0-9]{17,20}$' then return false; end if;
 insert into public.discord_config(singleton,guild_id) values(true,_guild) on conflict do nothing;
 return exists(select 1 from public.discord_config where singleton and guild_id=_guild);
end $$;
revoke all on function public.discord_configure(text) from public,anon,authenticated;
grant execute on function public.discord_configure(text) to service_role;

create function sixm_private.invite_qualified(p_user uuid, p_since timestamptz default null)
returns integer language sql stable security definer set search_path = '' as $$
 select count(*)::integer from public.invites i join auth.users u on u.id=i.invited_id
 join public.discord_links d on d.user_id=i.invited_id join public.discord_config c on c.singleton and c.guild_id=d.guild_id
 where i.inviter_id=p_user and u.email_confirmed_at is not null and d.member
 and d.checked_at > now()-interval '24 hours' and (p_since is null or d.checked_at >= p_since)
$$;
revoke all on function sixm_private.invite_qualified(uuid,timestamptz) from public,anon,authenticated,service_role;
create or replace function sixm_private.invite_enqueue(p_user uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
 if sixm_private.invite_qualified(p_user) >= sixm_private.invite_required() then
 insert into public.tester_access(user_id,status,requested_at) values(p_user,'pending',now()) on conflict(user_id) do nothing;
 end if;
end $$;

create function public.discord_invite_progress() returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb;
begin
 r := public.invite_progress();
 if r is null then return null; end if;
 return r || jsonb_build_object('qualified',sixm_private.invite_qualified((select auth.uid())));
end $$;
revoke all on function public.discord_invite_progress() from public,anon;
grant execute on function public.discord_invite_progress() to authenticated;

create function public.discord_link_save(_user uuid, _discord text, _guild text, _cipher text, _member boolean)
returns text language plpgsql security definer set search_path = '' as $$
declare v_inviter uuid;
begin
 if not exists(select 1 from auth.users where id=_user and email_confirmed_at is not null)
 or not exists(select 1 from public.discord_config where guild_id=_guild) then return 'invalid'; end if;
 begin
 insert into public.discord_links(user_id,discord_id,guild_id,tokens_cipher,member,checked_at)
 values(_user,_discord,_guild,_cipher,_member,clock_timestamp())
 on conflict(user_id) do update set discord_id=excluded.discord_id,guild_id=excluded.guild_id,tokens_cipher=excluded.tokens_cipher,
 member=excluded.member,checked_at=excluded.checked_at,updated_at=clock_timestamp();
 exception when unique_violation then return 'already_linked'; end;
 select inviter_id into v_inviter from public.invites where invited_id=_user;
 if v_inviter is not null then perform sixm_private.invite_enqueue(v_inviter); end if;
 return 'saved';
end $$;
revoke all on function public.discord_link_save(uuid,text,text,text,boolean) from public,anon,authenticated;
grant execute on function public.discord_link_save(uuid,text,text,text,boolean) to service_role;

create function public.discord_link_check(_user uuid,_previous text,_cipher text,_member boolean)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_inviter uuid;
begin
 update public.discord_links d set tokens_cipher=_cipher,member=_member,checked_at=clock_timestamp(),updated_at=clock_timestamp()
 where d.user_id=_user and d.tokens_cipher=_previous and exists(select 1 from public.discord_config c where c.guild_id=d.guild_id);
 if not found then return false; end if;
 select inviter_id into v_inviter from public.invites where invited_id=_user;
 if v_inviter is not null then perform sixm_private.invite_enqueue(v_inviter); end if;
 return true;
end $$;
revoke all on function public.discord_link_check(uuid,text,text,boolean) from public,anon,authenticated;
grant execute on function public.discord_link_check(uuid,text,text,boolean) to service_role;

create function public.discord_oauth_take(_state text,_browser text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare r public.discord_oauth_states%rowtype;
begin
 delete from public.discord_oauth_states where state_hash=_state and browser_hash=_browser and expires_at>clock_timestamp() returning * into r;
 if not found then return null; end if;
 return jsonb_build_object('user_id',r.user_id,'verifier_cipher',r.verifier_cipher,'redirect_uri',r.redirect_uri,'return_path',r.return_path);
end $$;
revoke all on function public.discord_oauth_take(text,text) from public,anon,authenticated;
grant execute on function public.discord_oauth_take(text,text) to service_role;

create function public.discord_oauth_cleanup() returns void language sql security definer set search_path = '' as $$
 delete from public.discord_oauth_states where state_hash in(select state_hash from public.discord_oauth_states where expires_at<now() order by expires_at limit 100)
$$;
revoke all on function public.discord_oauth_cleanup() from public,anon,authenticated;
grant execute on function public.discord_oauth_cleanup() to service_role;

create function public.admin_qualified_invites(_ids uuid[])
returns table(account_id uuid,qualified integer) language sql stable security definer set search_path = '' as $$
 select x,sixm_private.invite_qualified(x) from unnest(_ids) x
$$;
revoke all on function public.admin_qualified_invites(uuid[]) from public,anon,authenticated;
grant execute on function public.admin_qualified_invites(uuid[]) to service_role;

create function public.discord_beta_approve(_user uuid,_admin uuid,_since timestamptz)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
 if _since is null or _since<clock_timestamp()-interval '2 minutes' or _since>clock_timestamp()
 or not public.has_role(_admin,'admin') then return false; end if;
 perform 1 from public.invites i where i.inviter_id=_user order by i.invited_id for update;
 perform 1 from public.discord_links d join public.invites i on i.invited_id=d.user_id where i.inviter_id=_user order by d.user_id for update of d;
 if sixm_private.invite_qualified(_user,_since)<5 then return false; end if;
 update public.tester_access set status='approved',decided_by=_admin,decided_at=clock_timestamp(),updated_at=clock_timestamp()
 where user_id=_user and status='pending';
 return found;
end $$;
revoke all on function public.discord_beta_approve(uuid,uuid,timestamptz) from public,anon,authenticated;
grant execute on function public.discord_beta_approve(uuid,uuid,timestamptz) to service_role;

create function public.discord_account_deleted() returns trigger language plpgsql security definer set search_path = '' as $$
begin
 delete from public.discord_oauth_states where user_id=old.id;
 delete from public.discord_links where user_id=old.id;
 return old;
end $$;
revoke all on function public.discord_account_deleted() from public,anon,authenticated;
create trigger sixm_discord_account_deleted after delete on auth.users for each row execute function public.discord_account_deleted();