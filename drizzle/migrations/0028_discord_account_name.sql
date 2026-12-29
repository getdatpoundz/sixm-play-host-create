alter table public.discord_links add column discord_name text check (char_length(discord_name) between 1 and 100);
comment on column public.discord_links.discord_name is 'Username of discord_id as last seen; shown only to the account owner through the server.';

create or replace function public.discord_link_save(_user uuid, _discord text, _guild text, _cipher text, _member boolean)
returns text language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from auth.users where id = _user for key share;
  if not found or not exists (select 1 from public.discord_config where guild_id = _guild) then return 'invalid'; end if;
  insert into public.discord_links as d (user_id, discord_id, guild_id, tokens_cipher, member, checked_at)
  values (_user, _discord, _guild, _cipher, _member, clock_timestamp())
  on conflict (user_id) do update set discord_id = excluded.discord_id, guild_id = excluded.guild_id, tokens_cipher = excluded.tokens_cipher,
    -- A name belongs to one Discord account and never follows a change to another.
    discord_name = case when d.discord_id = excluded.discord_id then d.discord_name end,
    member = excluded.member, checked_at = excluded.checked_at, updated_at = clock_timestamp();
  return 'saved';
exception when unique_violation then return 'already_linked';
end $$;