create or replace function public.admin_list_accounts(_search text, _filter text, _days integer, _limit integer, _offset integer)
returns table(account_id uuid, account_email text, registered_at timestamptz, confirmed_at timestamptz, last_seen_at timestamptz, is_suspended boolean, is_admin boolean, script_count bigint, tester_status text, total_count bigint)
language sql stable security definer set search_path to 'public' as $function$
  select
    u.id,
    u.email::text,
    u.created_at,
    u.email_confirmed_at,
    u.last_sign_in_at,
    coalesce(u.banned_until > now(), false),
    exists (select 1 from public.user_roles r where r.user_id = u.id and r.role = 'admin'),
    (select count(*) from public.scripts s where s.creator_id = u.id),
    t.status,
    count(*) over ()
  from auth.users u
  left join public.tester_access t on t.user_id = u.id
  left join public.discord_links d on d.user_id = u.id
  where (_search = '' or position(lower(_search) in lower(u.email::text)) > 0 or position(lower(_search) in lower(coalesce(d.discord_name, ''))) > 0)
    and (_days <= 0 or u.created_at >= now() - make_interval(days => _days))
    and (case _filter
      when 'confirmed' then u.email_confirmed_at is not null
      when 'unconfirmed' then u.email_confirmed_at is null
      when 'suspended' then coalesce(u.banned_until > now(), false)
      when 'admins' then exists (select 1 from public.user_roles r where r.user_id = u.id and r.role = 'admin')
      when 'testers' then t.status = 'approved'
      when 'tester_requests' then t.status = 'pending'
      when 'discord_connected' then d.user_id is not null
      when 'discord_member' then coalesce(d.member, false)
      when 'discord_outside' then d.user_id is not null and not d.member
      when 'discord_none' then d.user_id is null
      else true
    end)
  order by u.created_at desc, u.id
  limit least(greatest(_limit, 1), 1000)
  offset greatest(_offset, 0)
$function$;

create function public.admin_discord_status(_ids uuid[])
returns table(account_id uuid, member boolean, discord_name text, checked_at timestamptz)
language sql stable security definer set search_path to '' as $function$
  select d.user_id, d.member, coalesce(d.discord_name, ''), coalesce(d.checked_at, d.updated_at) from public.discord_links d where d.user_id = any(_ids)
$function$;
revoke all on function public.admin_discord_status(uuid[]) from public, anon, authenticated;
grant execute on function public.admin_discord_status(uuid[]) to service_role;