alter table public.profiles alter constraint profiles_user_id_fkey deferrable initially immediate;

create table sixm_private.friendships (
  user_low uuid not null,
  user_high uuid not null,
  requested_by uuid not null,
  status text not null default 'pending',
  created_at timestamptz not null default pg_catalog.now(),
  accepted_at timestamptz,
  constraint friendships_pkey primary key (user_low, user_high),
  constraint friendships_user_low_fkey foreign key (user_low) references public.profiles (user_id) on delete cascade deferrable initially immediate,
  constraint friendships_user_high_fkey foreign key (user_high) references public.profiles (user_id) on delete cascade deferrable initially immediate,
  constraint friendships_ordered check (user_low < user_high),
  constraint friendships_requester check (requested_by = user_low or requested_by = user_high),
  constraint friendships_status check (status in ('pending', 'accepted')),
  constraint friendships_accepted_at check ((status = 'accepted') = (accepted_at is not null))
);
create index friendships_user_high_idx on sixm_private.friendships (user_high);

create table sixm_private.friend_presence (
  user_id uuid not null,
  seen_at timestamptz not null,
  constraint friend_presence_pkey primary key (user_id),
  constraint friend_presence_user_id_fkey foreign key (user_id) references public.profiles (user_id) on delete cascade deferrable initially immediate
);

create table sixm_private.friend_rate (
  user_id uuid not null,
  action text not null,
  window_start timestamptz not null,
  hits integer not null,
  constraint friend_rate_pkey primary key (user_id, action, window_start),
  constraint friend_rate_action check (action in ('list', 'request', 'request_hour', 'change')),
  constraint friend_rate_hits check (hits > 0)
);

alter table sixm_private.friendships enable row level security;
alter table sixm_private.friend_presence enable row level security;
alter table sixm_private.friend_rate enable row level security;
revoke all on table sixm_private.friendships from public, anon, authenticated, service_role;
revoke all on table sixm_private.friend_presence from public, anon, authenticated, service_role;
revoke all on table sixm_private.friend_rate from public, anon, authenticated, service_role;

comment on table sixm_private.friendships is 'Account friendships for public.sixm_friends. One row per pair, ordered ids, pending until the recipient accepts.';
comment on table sixm_private.friend_presence is 'Last launcher friends-list pulse per account; only ever turned into an online flag for accepted friends.';
comment on table sixm_private.friend_rate is 'Per-account attempt counters for public.sixm_friends.';

create function sixm_private.friend_hit(p_user uuid, p_action text, p_window timestamptz, p_limit integer)
returns boolean
language sql
volatile
set search_path = ''
as $$
  with bumped as (
    insert into sixm_private.friend_rate as r (user_id, action, window_start, hits)
    values (p_user, p_action, p_window, 1)
    on conflict (user_id, action, window_start) do update set hits = r.hits + 1
    returning r.hits
  )
  select b.hits <= p_limit from bumped b;
$$;

create function sixm_private.friends_state(p_uid uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select pg_catalog.jsonb_build_object('ok', true, 'friends', coalesce((
    select pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'user_id', x.other,
        'display_name', x.display_name,
        'avatar_path', x.avatar_path,
        'status', x.status,
        'online', x.online
      ) order by x.ord, pg_catalog.lower(x.display_name), x.other
    )
    from (
      select
        o.other,
        coalesce(p.display_name, '') as display_name,
        case when f.status = 'accepted' then p.avatar_path end as avatar_path,
        case when f.status = 'accepted' then 'friend' when f.requested_by = p_uid then 'outgoing' else 'incoming' end as status,
        case when f.status = 'accepted' then 0 when f.requested_by = p_uid then 2 else 1 end as ord,
        (f.status = 'accepted' and exists (
          select 1 from sixm_private.friend_presence s
          where s.user_id = o.other and s.seen_at > pg_catalog.now() - interval '2 minutes'
        )) as online
      from sixm_private.friendships f
      cross join lateral (select case when f.user_low = p_uid then f.user_high else f.user_low end as other) o
      join public.profiles p on p.user_id = o.other
      where f.user_low = p_uid or f.user_high = p_uid
    ) x
  ), '[]'::jsonb));
$$;

create function sixm_private.friends_core(p_uid uuid, p_action text, p_username text, p_peer uuid)
returns jsonb
language plpgsql
volatile
set search_path = ''
as $$
declare
  c_max constant integer := 300;
  v_now timestamptz := pg_catalog.now();
  v_minute timestamptz := pg_catalog.date_trunc('minute', pg_catalog.now());
  v_other uuid;
  v_low uuid;
  v_high uuid;
  v_status text;
  v_requester uuid;
  v_count integer;
begin
  delete from sixm_private.friend_rate r where r.user_id = p_uid and r.window_start < v_now - interval '2 hours';

  if p_action = 'list' then
    if not sixm_private.friend_hit(p_uid, 'list', v_minute, 20) then
      return pg_catalog.jsonb_build_object('ok', false, 'error', 'rate_limit');
    end if;
    if p_username is not null or p_peer is not null then
      return pg_catalog.jsonb_build_object('ok', false, 'error', 'invalid');
    end if;
    insert into sixm_private.friend_presence as s (user_id, seen_at)
    select p.user_id, v_now from public.profiles p where p.user_id = p_uid
    on conflict (user_id) do update set seen_at = excluded.seen_at;
    return sixm_private.friends_state(p_uid);
  end if;

  if p_action = 'request' then
    -- Counted before anything else, so wrong names and repeats are throttled too.
    if not sixm_private.friend_hit(p_uid, 'request', v_minute, 5)
      or not sixm_private.friend_hit(p_uid, 'request_hour', pg_catalog.date_trunc('hour', v_now), 30) then
      return pg_catalog.jsonb_build_object('ok', false, 'error', 'rate_limit');
    end if;
    if p_peer is not null or p_username is null
      or pg_catalog.char_length(p_username) not between 3 and 20
      or not ((p_username collate "C") ~ '^[A-Za-z0-9_-]+$') then
      return pg_catalog.jsonb_build_object('ok', false, 'error', 'invalid');
    end if;
    if not exists (select 1 from public.profiles p where p.user_id = p_uid and p.display_name is not null) then
      return pg_catalog.jsonb_build_object('ok', false, 'error', 'name_required');
    end if;
    select p.user_id into v_other from public.profiles p
    where pg_catalog.lower(p.display_name) = pg_catalog.lower(p_username);
    if v_other is null then
      return pg_catalog.jsonb_build_object('ok', false, 'error', 'not_found');
    end if;
    if v_other = p_uid then
      return pg_catalog.jsonb_build_object('ok', false, 'error', 'self');
    end if;
  elsif p_action in ('accept', 'decline', 'cancel', 'remove') then
    if not sixm_private.friend_hit(p_uid, 'change', v_minute, 30) then
      return pg_catalog.jsonb_build_object('ok', false, 'error', 'rate_limit');
    end if;
    if p_username is not null or p_peer is null then
      return pg_catalog.jsonb_build_object('ok', false, 'error', 'invalid');
    end if;
    if p_peer = p_uid then
      return pg_catalog.jsonb_build_object('ok', false, 'error', 'self');
    end if;
    v_other := p_peer;
  else
    if not sixm_private.friend_hit(p_uid, 'change', v_minute, 30) then
      return pg_catalog.jsonb_build_object('ok', false, 'error', 'rate_limit');
    end if;
    return pg_catalog.jsonb_build_object('ok', false, 'error', 'invalid');
  end if;

  v_low := least(p_uid, v_other);
  v_high := greatest(p_uid, v_other);
  -- Both accounts are locked in a fixed order, so two launchers cannot race each other.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_low::text, 6));
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_high::text, 6));

  select f.status, f.requested_by into v_status, v_requester
  from sixm_private.friendships f
  where f.user_low = v_low and f.user_high = v_high
  for update;

  if p_action = 'request' then
    if v_status = 'accepted' then
      return pg_catalog.jsonb_build_object('ok', false, 'error', 'already_friends');
    elsif v_status is not null then
      return pg_catalog.jsonb_build_object('ok', false, 'error', 'pending');
    end if;
    select pg_catalog.count(*) into v_count from sixm_private.friendships f where f.user_low = p_uid or f.user_high = p_uid;
    if v_count >= c_max then
      return pg_catalog.jsonb_build_object('ok', false, 'error', 'limit');
    end if;
    select pg_catalog.count(*) into v_count from sixm_private.friendships f where f.user_low = v_other or f.user_high = v_other;
    if v_count >= c_max then
      return pg_catalog.jsonb_build_object('ok', false, 'error', 'limit');
    end if;
    insert into sixm_private.friendships (user_low, user_high, requested_by, status, created_at)
    values (v_low, v_high, p_uid, 'pending', v_now);
  elsif p_action = 'accept' then
    if v_status is distinct from 'pending' or v_requester is distinct from v_other then
      return pg_catalog.jsonb_build_object('ok', false, 'error', 'not_found');
    end if;
    update sixm_private.friendships f set status = 'accepted', accepted_at = v_now
    where f.user_low = v_low and f.user_high = v_high;
  elsif p_action = 'decline' then
    if v_status is distinct from 'pending' or v_requester is distinct from v_other then
      return pg_catalog.jsonb_build_object('ok', false, 'error', 'not_found');
    end if;
    delete from sixm_private.friendships f where f.user_low = v_low and f.user_high = v_high;
  elsif p_action = 'cancel' then
    if v_status is distinct from 'pending' or v_requester is distinct from p_uid then
      return pg_catalog.jsonb_build_object('ok', false, 'error', 'not_found');
    end if;
    delete from sixm_private.friendships f where f.user_low = v_low and f.user_high = v_high;
  else
    if v_status is distinct from 'accepted' then
      return pg_catalog.jsonb_build_object('ok', false, 'error', 'not_found');
    end if;
    delete from sixm_private.friendships f where f.user_low = v_low and f.user_high = v_high;
  end if;

  return sixm_private.friends_state(p_uid);
end;
$$;

create function sixm_private.friend_avatar_core(p_uid uuid, p_name text)
returns boolean
language sql
stable
set search_path = ''
as $$
  select p_uid is not null and p_name is not null and exists (
    select 1
    from sixm_private.friendships f
    join public.profiles p
      on p.user_id = case when f.user_low = p_uid then f.user_high else f.user_low end
    where (f.user_low = p_uid or f.user_high = p_uid)
      and f.status = 'accepted'
      and p.avatar_path = p_name
  );
$$;

revoke all on function sixm_private.friend_hit(uuid, text, timestamptz, integer) from public, anon, authenticated, service_role;
revoke all on function sixm_private.friends_state(uuid) from public, anon, authenticated, service_role;
revoke all on function sixm_private.friends_core(uuid, text, text, uuid) from public, anon, authenticated, service_role;
revoke all on function sixm_private.friend_avatar_core(uuid, text) from public, anon, authenticated, service_role;

create function public.sixm_friends(p_action text, p_username text default null, p_peer uuid default null)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  c_unavailable constant jsonb := pg_catalog.jsonb_build_object('ok', false, 'error', 'unavailable');
  v_uid uuid := auth.uid();
begin
  if v_uid is null or not sixm_private.account_active(v_uid) then
    return c_unavailable;
  end if;
  return sixm_private.friends_core(v_uid, p_action, p_username, p_peer);
exception when others then
  return c_unavailable;
end;
$$;

revoke all on function public.sixm_friends(text, text, uuid) from public, anon, service_role;
grant execute on function public.sixm_friends(text, text, uuid) to authenticated;

-- Used only by the storage rule below: true when the file is the current picture of an accepted friend of the caller.
create function public.sixm_friend_avatar(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select sixm_private.friend_avatar_core(auth.uid(), p_name);
$$;

revoke all on function public.sixm_friend_avatar(text) from public, anon, service_role;
grant execute on function public.sixm_friend_avatar(text) to authenticated;

create policy "Accounts read an accepted friend's current profile picture"
  on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and public.sixm_friend_avatar(name));