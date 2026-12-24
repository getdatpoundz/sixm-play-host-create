-- One-use, 30-second admin tickets for the SIXM desktop F1 in-game admin commands.
-- Entry points: public.sixm_admin_issue (admins) and public.sixm_admin_redeem (yes/no only).

create table sixm_private.admin_tickets (
  ticket_hash text collate "C" primary key,
  binding text collate "C" not null,
  issuer_id uuid not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  constraint admin_tickets_hash_format check (ticket_hash ~ '^[0-9a-f]{64}$'),
  constraint admin_tickets_binding_format check (binding ~ '^[0-9a-f]{64}$'),
  constraint admin_tickets_lifetime check (expires_at > created_at and expires_at <= created_at + interval '30 seconds')
);
create index admin_tickets_expires_at_idx on sixm_private.admin_tickets (expires_at);
create index admin_tickets_issuer_id_idx on sixm_private.admin_tickets (issuer_id);

create table sixm_private.admin_ticket_rate (
  user_id uuid not null,
  window_start timestamptz not null,
  hits integer not null default 1,
  primary key (user_id, window_start),
  constraint admin_ticket_rate_hits check (hits > 0)
);
create index admin_ticket_rate_window_start_idx on sixm_private.admin_ticket_rate (window_start);

alter table sixm_private.admin_tickets enable row level security;
alter table sixm_private.admin_ticket_rate enable row level security;
revoke all on table sixm_private.admin_tickets from public, anon, authenticated, service_role;
revoke all on table sixm_private.admin_ticket_rate from public, anon, authenticated, service_role;

comment on table sixm_private.admin_tickets is 'Digests of one-use in-game admin tickets. Reached only through public.sixm_admin_issue and public.sixm_admin_redeem.';
comment on table sixm_private.admin_ticket_rate is 'Per-admin, per-minute ticket counters for public.sixm_admin_issue.';

-- Trusted role check that does not depend on the caller's session.
create function sixm_private.admin_holds_role(p_uid uuid)
returns boolean
language sql
stable
set search_path = ''
as $$
  select p_uid is not null
    and exists (
      select 1 from public.user_roles r
      where r.user_id = p_uid and r.role = 'admin'::public.app_role
    )
    and sixm_private.account_active(p_uid);
$$;

-- Validates the binding, cleans up a bounded batch, counts the attempt and stores a ticket digest.
create function sixm_private.admin_issue_core(p_uid uuid, p_binding text)
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  c_limit constant integer := 20;
  v_now timestamptz := pg_catalog.now();
  v_hits integer;
  v_ticket text;
begin
  if p_uid is null or p_binding is null or not ((p_binding collate "C") ~ '^[0-9a-f]{64}$') then
    raise exception 'invalid_binding' using errcode = '22023';
  end if;

  delete from sixm_private.admin_tickets t
  where t.ticket_hash in (
    select x.ticket_hash from sixm_private.admin_tickets x
    where x.expires_at <= v_now
    order by x.expires_at
    limit 200
    for update skip locked
  );
  delete from sixm_private.admin_ticket_rate r
  where (r.user_id, r.window_start) in (
    select x.user_id, x.window_start from sixm_private.admin_ticket_rate x
    where x.window_start < v_now - interval '2 minutes'
    order by x.window_start
    limit 200
    for update skip locked
  );

  insert into sixm_private.admin_ticket_rate as r (user_id, window_start, hits)
  values (p_uid, pg_catalog.date_trunc('minute', v_now), 1)
  on conflict (user_id, window_start) do update set hits = r.hits + 1
  returning r.hits into v_hits;
  if v_hits > c_limit then
    raise exception 'rate_limited' using errcode = 'PT429';
  end if;

  v_ticket := pg_catalog.encode(pg_catalog.sha256(
    pg_catalog.uuid_send(pg_catalog.gen_random_uuid())
    || pg_catalog.uuid_send(pg_catalog.gen_random_uuid())
    || pg_catalog.uuid_send(pg_catalog.gen_random_uuid())
  ), 'hex');

  insert into sixm_private.admin_tickets (ticket_hash, binding, issuer_id, created_at, expires_at)
  values (
    pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(v_ticket, 'UTF8')), 'hex'),
    p_binding, p_uid, v_now, v_now + interval '30 seconds'
  );
  return v_ticket;
end;
$$;

-- Atomically removes the exactly matching, unexpired ticket and returns its issuer; null otherwise.
create function sixm_private.admin_ticket_consume(p_ticket text, p_binding text)
returns uuid
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_issuer uuid;
begin
  if p_ticket is null or p_binding is null
    or not ((p_ticket collate "C") ~ '^[0-9a-f]{64}$')
    or not ((p_binding collate "C") ~ '^[0-9a-f]{64}$') then
    return null;
  end if;
  delete from sixm_private.admin_tickets t
  where t.ticket_hash = pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_ticket, 'UTF8')), 'hex')
    and t.binding = p_binding
    and t.expires_at > pg_catalog.now()
  returning t.issuer_id into v_issuer;
  return v_issuer;
end;
$$;

revoke all on function sixm_private.admin_holds_role(uuid) from public, anon, authenticated, service_role;
revoke all on function sixm_private.admin_issue_core(uuid, text) from public, anon, authenticated, service_role;
revoke all on function sixm_private.admin_ticket_consume(text, text) from public, anon, authenticated, service_role;

create function public.sixm_admin_issue(p_binding text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null
    or not coalesce(public.has_role(v_uid, 'admin'::public.app_role), false)
    or not sixm_private.admin_holds_role(v_uid) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return sixm_private.admin_issue_core(v_uid, p_binding);
end;
$$;

create function public.sixm_admin_redeem(p_ticket text, p_binding text)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_issuer uuid;
begin
  v_issuer := sixm_private.admin_ticket_consume(p_ticket, p_binding);
  if v_issuer is null then
    return false;
  end if;
  return coalesce(sixm_private.admin_holds_role(v_issuer), false);
exception when others then
  return false;
end;
$$;

revoke all on function public.sixm_admin_issue(text) from public, anon, authenticated, service_role;
revoke all on function public.sixm_admin_redeem(text, text) from public, anon, authenticated, service_role;
grant execute on function public.sixm_admin_issue(text) to authenticated;
grant execute on function public.sixm_admin_redeem(text, text) to anon, authenticated;

comment on function public.sixm_admin_issue(text) is 'Admins only: issues a 30-second one-use ticket bound to one game session and command.';
comment on function public.sixm_admin_redeem(text, text) is 'Consumes a matching unexpired ticket once; true only if its issuer is still an active admin.';