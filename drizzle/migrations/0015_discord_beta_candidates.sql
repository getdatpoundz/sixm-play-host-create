create function public.discord_beta_candidates(_user uuid,_after uuid default null) returns table(user_id uuid,guild_id text,tokens_cipher text)
language sql stable security definer set search_path = '' as $$
 select d.user_id,d.guild_id,d.tokens_cipher from public.discord_links d join public.invites i on i.invited_id=d.user_id
 join auth.users u on u.id=d.user_id join public.discord_config c on c.guild_id=d.guild_id
 where i.inviter_id=_user and d.member and u.email_confirmed_at is not null and (_after is null or d.user_id>_after)
 order by d.user_id limit 20
$$;
revoke all on function public.discord_beta_candidates(uuid,uuid) from public,anon,authenticated;
grant execute on function public.discord_beta_candidates(uuid,uuid) to service_role;