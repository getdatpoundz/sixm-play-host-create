-- One anonymous row per opened page load; nothing links it to an account.
create table sixm_private.site_visits (
  id uuid primary key,
  first_path text not null,
  path text not null,
  pages integer not null default 1,
  device text not null,
  country text,
  started_at timestamptz not null default now(),
  seen_at timestamptz not null default now(),
  ended_at timestamptz
);
create index site_visits_seen on sixm_private.site_visits (seen_at desc);
create index site_visits_started on sixm_private.site_visits (started_at desc);

create table sixm_private.discord_activity (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  kind text not null,
  created_at timestamptz not null default now()
);
create index discord_activity_created on sixm_private.discord_activity (created_at desc);
revoke all on sixm_private.site_visits, sixm_private.discord_activity from public, anon, authenticated, service_role;

create function public.site_visit_ping(_id uuid, _path text, _device text, _country text, _leave boolean) returns void
language plpgsql security definer set search_path to '' as $function$
begin
  if _leave then
    update sixm_private.site_visits set seen_at = now(), ended_at = now() where id = _id and ended_at is null;
    return;
  end if;
  update sixm_private.site_visits
  set pages = pages + (path <> left(_path, 200))::int, path = left(_path, 200), seen_at = now(), ended_at = null
  where id = _id;
  if found then return; end if;
  insert into sixm_private.site_visits (id, first_path, path, device, country)
  values (_id, left(_path, 200), left(_path, 200), _device, _country)
  on conflict (id) do nothing;
  delete from sixm_private.site_visits where seen_at < now() - interval '7 days';
end $function$;

-- A visit is live while its page is in view: it reports every 30 seconds, and may miss one report.
create function public.admin_live_visits() returns jsonb
language sql stable security definer set search_path to '' as $function$
  with live as (
    select * from sixm_private.site_visits where ended_at is null and seen_at > now() - interval '75 seconds'
  ), day as (
    select count(*) visits, coalesce(sum(pages), 0) pages from sixm_private.site_visits where started_at > now() - interval '24 hours'
  )
  select jsonb_build_object(
    'now', (select count(*) from live), 'visits', day.visits, 'pages', day.pages,
    'items', coalesce((select jsonb_agg(jsonb_build_object('id', l.id, 'path', l.path, 'pages', l.pages, 'device', l.device,
      'country', l.country, 'startedAt', l.started_at) order by l.started_at desc, l.id)
      from (select * from live order by started_at desc, id limit 100) l), '[]'::jsonb))
  from day
$function$;

create function public.discord_activity_capture() returns trigger
language plpgsql security definer set search_path to '' as $function$
declare v_kind text;
begin
  if tg_op = 'DELETE' then v_kind := 'discord_disconnected';
  elsif tg_op = 'INSERT' or new.discord_id <> old.discord_id then v_kind := case when new.member then 'discord_member' else 'discord_connected' end;
  elsif new.member and not old.member then v_kind := 'discord_joined';
  elsif old.member and not new.member then v_kind := 'discord_left';
  else return null;
  end if;
  insert into sixm_private.discord_activity (user_id, kind) values (case when tg_op = 'DELETE' then old.user_id else new.user_id end, v_kind);
  delete from sixm_private.discord_activity where created_at < now() - interval '90 days';
  return null;
exception when others then
  -- A missing log line must never stop a member from connecting.
  return null;
end $function$;
create trigger sixm_discord_activity after insert or update or delete on public.discord_links
for each row execute function public.discord_activity_capture();

create function public.admin_activity(_category text, _limit integer, _offset integer)
returns table(id text, at timestamptz, category text, kind text, who text, detail text)
language sql stable security definer set search_path to '' as $function$
  select e.* from (
    select 'signup:' || u.id, u.created_at, 'accounts', 'signup', u.email::text, coalesce('Invited by ' || inviter.email, '')
      from auth.users u left join public.invites i on i.invited_id = u.id left join auth.users inviter on inviter.id = i.inviter_id
    union all
    select 'confirmed:' || u.id, u.email_confirmed_at, 'accounts', 'confirmed', u.email::text, ''
      from auth.users u where u.email_confirmed_at is not null
    union all
    select 'signin:' || s.id, s.created_at, 'accounts', 'signin', u.email::text, '' from auth.sessions s join auth.users u on u.id = s.user_id
    union all
    select 'discord:' || d.id, d.created_at, 'discord', d.kind, u.email::text, '' from sixm_private.discord_activity d join auth.users u on u.id = d.user_id
    union all
    select 'download:' || d.user_id || d.script_id, d.updated_at, 'scripts', 'script_download', u.email::text, s.title || ' ' || d.version
      from public.script_downloads d join public.scripts s on s.id = d.script_id left join auth.users u on u.id = d.user_id
    union all
    select 'version:' || v.id, v.created_at, 'scripts', 'script_version', u.email::text, s.title || ' ' || v.version
      from public.script_versions v join public.scripts s on s.id = v.script_id left join auth.users u on u.id = s.creator_id
    union all
    select 'report:' || r.id, r.created_at, 'scripts', 'script_report', u.email::text, s.title
      from public.script_reports r join public.scripts s on s.id = r.script_id left join auth.users u on u.id = r.reporter_id
    union all
    select 'server:' || s.id, s.created_at, 'servers', 'server_created', u.email::text, s.name
      from public.servers s left join auth.users u on u.id = s.owner_id
    union all
    select 'serverlog:' || a.id, a.created_at, 'servers', a.kind, u.email::text, s.name || coalesce(' · ' || nullif(a.detail, ''), '')
      from public.server_activity a join public.servers s on s.id = a.server_id left join auth.users u on u.id = a.actor_id
    union all
    select 'partner:' || p.id, p.created_at, 'partners', 'partner_inquiry', p.email, p.community from public.partner_inquiries p
    union all
    select 'admin:' || a.id, a.created_at, 'admin', a.action, a.admin_email, a.target_email from public.admin_actions a
    union all
    select 'draw:' || d.id, d.created_at, 'admin', 'beta_draw', d.admin_email, d.winners || ' of ' || d.entrants || ' selected' from public.beta_draws d
    union all
    select 'visit:' || v.id, v.started_at, 'visits', 'visit', null, v.first_path || ' · ' || v.pages || case when v.pages = 1 then ' page' else ' pages' end
      || ' · ' || v.device || coalesce(' · ' || v.country, '') from sixm_private.site_visits v
  ) e(id, at, category, kind, who, detail)
  where e.category = _category or (_category = 'all' and e.category <> 'visits')
  order by e.at desc, e.id
  limit least(greatest(_limit, 1), 101) offset greatest(_offset, 0)
$function$;

revoke all on function public.site_visit_ping(uuid, text, text, text, boolean), public.admin_live_visits(),
  public.discord_activity_capture(), public.admin_activity(text, integer, integer) from public, anon, authenticated;
grant execute on function public.site_visit_ping(uuid, text, text, text, boolean), public.admin_live_visits(),
  public.admin_activity(text, integer, integer) to service_role;