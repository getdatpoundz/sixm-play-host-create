create or replace function public.discord_link_save(_user uuid, _discord text, _guild text, _cipher text, _member boolean)
returns text language plpgsql security definer set search_path = '' as $$
declare v_inviter uuid;
begin
 perform 1 from auth.users where id=_user for key share;
 if not found or not exists(select 1 from public.discord_config where guild_id=_guild) then return 'invalid'; end if;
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