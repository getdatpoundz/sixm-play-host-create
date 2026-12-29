-- The welcome email: at most one per account, only for emails confirmed after the published site first asked.
create table sixm_private.welcome_email_start (
  singleton boolean primary key default true check (singleton),
  starts_at timestamptz not null
);
create table sixm_private.welcome_emails (
  user_id uuid primary key references auth.users(id) on delete cascade,
  claimed_at timestamptz not null default now(),
  attempts smallint not null default 1,
  sent_at timestamptz
);
revoke all on sixm_private.welcome_email_start, sixm_private.welcome_emails from public, anon, authenticated, service_role;

-- Returns the address to send to, or null. A claim that was never settled runs out after ten minutes.
create function public.welcome_email_claim(_user uuid) returns text
language plpgsql security definer set search_path to '' as $function$
declare v_email text;
begin
  -- The first caller confirmed moments before this ran, so the start reaches a little back.
  insert into sixm_private.welcome_email_start (starts_at) values (now() - interval '10 minutes') on conflict do nothing;
  select u.email into v_email from auth.users u, sixm_private.welcome_email_start s
  where u.id = _user and u.email <> '' and u.email_confirmed_at >= s.starts_at;
  if v_email is null then return null; end if;
  insert into sixm_private.welcome_emails as w (user_id) values (_user)
  on conflict (user_id) do update set claimed_at = now(), attempts = w.attempts + 1
  where w.sent_at is null and w.attempts < 5 and w.claimed_at < now() - interval '10 minutes';
  if not found then return null; end if;
  return v_email;
end $function$;

create function public.welcome_email_done(_user uuid) returns void
language sql security definer set search_path to '' as $function$
  update sixm_private.welcome_emails set sent_at = now() where user_id = _user and sent_at is null
$function$;

revoke all on function public.welcome_email_claim(uuid), public.welcome_email_done(uuid) from public, anon, authenticated;
grant execute on function public.welcome_email_claim(uuid), public.welcome_email_done(uuid) to service_role;