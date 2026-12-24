alter table public.discord_links add column recheck_attempt_at timestamptz;

create table sixm_private.invite_recheck (
  user_id uuid primary key references auth.users(id) on delete cascade,
  last_at timestamptz not null default now()
);
alter table sixm_private.invite_recheck enable row level security;
revoke all on table sixm_private.invite_recheck from public, anon, authenticated, service_role;

-- Invited accounts of p_user that were verified as members before, with confirmed email,
-- whose last successful check is older than the freshness window. They give no credit until re-checked.
create function sixm_private.invite_recheckable(p_user uuid)
returns integer language sql stable security definer set search_path = '' as $$
  select count(*)::integer from public.invites i join auth.users u on u.id = i.invited_id
  join public.discord_links d on d.user_id = i.invited_id
  join public.discord_config c on c.singleton and c.guild_id = d.guild_id
  where i.inviter_id = p_user and u.email_confirmed_at is not null and d.member
    and (d.checked_at is null or d.checked_at <= now() - interval '24 hours')
$$;
revoke all on function sixm_private.invite_recheckable(uuid) from public, anon, authenticated, service_role;

-- Claims a small batch of stale, previously verified connections for a live re-check by the server.
-- Bounded: only when five could be reached, one batch per inviter per 5 minutes, each connection at
-- most once per 30 minutes, least recently tried first so one failing connection is not retried forever.
create function public.discord_invite_recheck_claim(_user uuid)
returns table(user_id uuid, guild_id text, tokens_cipher text)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare v_need integer;
begin
  if _user is null or exists(select 1 from public.tester_access t where t.user_id = _user) then return; end if;
  v_need := sixm_private.invite_required() - sixm_private.invite_qualified(_user);
  if v_need <= 0 then perform sixm_private.invite_enqueue(_user); return; end if;
  if sixm_private.invite_recheckable(_user) < v_need then return; end if;
  insert into sixm_private.invite_recheck as r (user_id, last_at) values (_user, clock_timestamp())
  on conflict (user_id) do update set last_at = excluded.last_at
  where r.last_at < clock_timestamp() - interval '5 minutes';
  if not found then return; end if;
  return query
  with picked as (
    select d.user_id from public.discord_links d
    join public.invites i on i.invited_id = d.user_id
    join auth.users u on u.id = d.user_id
    join public.discord_config c on c.singleton and c.guild_id = d.guild_id
    where i.inviter_id = _user and d.member and u.email_confirmed_at is not null
      and (d.checked_at is null or d.checked_at <= now() - interval '24 hours')
      and (d.recheck_attempt_at is null or d.recheck_attempt_at < clock_timestamp() - interval '30 minutes')
    order by d.recheck_attempt_at nulls first, d.checked_at desc nulls last, d.user_id
    limit least(v_need + 1, 6) for update of d skip locked
  )
  update public.discord_links d set recheck_attempt_at = clock_timestamp()
  from picked p where d.user_id = p.user_id
  returning d.user_id, d.guild_id, d.tokens_cipher;
end $$;
revoke all on function public.discord_invite_recheck_claim(uuid) from public, anon, authenticated;
grant execute on function public.discord_invite_recheck_claim(uuid) to service_role;

create or replace function public.discord_invite_progress() returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb; v_uid uuid := (select auth.uid());
begin
 r := public.invite_progress();
 if r is null then return null; end if;
 return r || jsonb_build_object('qualified', sixm_private.invite_qualified(v_uid), 'recheck', sixm_private.invite_recheckable(v_uid));
end $$;