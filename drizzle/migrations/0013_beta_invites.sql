create table public.invite_codes (
  user_id uuid primary key,
  code text collate "C" not null unique,
  created_at timestamptz not null default now(),
  constraint invite_codes_code_format check (code ~ '^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$')
);
create table public.invites (
  invited_id uuid primary key,
  inviter_id uuid not null,
  created_at timestamptz not null default now(),
  constraint invites_not_self check (invited_id <> inviter_id)
);
create index invites_inviter_id_idx on public.invites (inviter_id);

revoke all on public.invite_codes, public.invites from public, anon, authenticated;
grant all on public.invite_codes, public.invites to service_role;
alter table public.invite_codes enable row level security;
alter table public.invites enable row level security;

-- How many confirmed invites earn a place in the admin's beta queue.
create function sixm_private.invite_required()
returns integer language sql immutable set search_path = '' as $$ select 5 $$;

-- Invited accounts of p_user that exist and have confirmed their email.
create function sixm_private.invite_confirmed(p_user uuid)
returns integer language sql stable security definer set search_path = '' as $$
  select count(*)::integer
  from public.invites i
  join auth.users u on u.id = i.invited_id
  where i.inviter_id = p_user and u.email_confirmed_at is not null
$$;

-- Puts p_user in the admin's queue once, as pending. Never approves, never touches an existing decision.
create function sixm_private.invite_enqueue(p_user uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if sixm_private.invite_confirmed(p_user) >= sixm_private.invite_required() then
    insert into public.tester_access (user_id, status, requested_at)
    values (p_user, 'pending', now())
    on conflict (user_id) do nothing;
  end if;
end;
$$;

revoke all on function sixm_private.invite_required() from public, anon, authenticated, service_role;
revoke all on function sixm_private.invite_confirmed(uuid) from public, anon, authenticated, service_role;
revoke all on function sixm_private.invite_enqueue(uuid) from public, anon, authenticated, service_role;

-- The caller's own invite code (made on first use) and progress. Answers only for auth.uid().
create function public.invite_progress()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_code text;
  v_raw bytea;
  v_try integer := 0;
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  if v_uid is null or not exists (select 1 from auth.users u where u.id = v_uid and u.email_confirmed_at is not null) then
    return null;
  end if;
  select c.code into v_code from public.invite_codes c where c.user_id = v_uid;
  while v_code is null and v_try < 6 loop
    v_try := v_try + 1;
    v_raw := pg_catalog.uuid_send(pg_catalog.gen_random_uuid());
    v_code := '';
    for i in 0..7 loop
      v_code := v_code || substr(v_alphabet, 1 + (get_byte(v_raw, i) % 32), 1);
    end loop;
    begin
      insert into public.invite_codes (user_id, code) values (v_uid, v_code);
    exception when unique_violation then
      select c.code into v_code from public.invite_codes c where c.user_id = v_uid;
    end;
  end loop;
  if v_code is null then
    return null;
  end if;
  perform sixm_private.invite_enqueue(v_uid);
  return jsonb_build_object(
    'code', v_code,
    'confirmed', sixm_private.invite_confirmed(v_uid),
    'required', sixm_private.invite_required()
  );
end;
$$;
revoke all on function public.invite_progress() from public, anon;
grant execute on function public.invite_progress() to authenticated, service_role;

-- Records who invited a new account, from the code sent with the registration. Never blocks a signup.
create function public.invite_capture()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_code text;
begin
  begin
    v_code := upper(new.raw_user_meta_data ->> 'invite');
    if v_code is not null and v_code ~ '^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$' then
      insert into public.invites (invited_id, inviter_id)
      select new.id, c.user_id from public.invite_codes c where c.code = v_code and c.user_id <> new.id
      on conflict (invited_id) do nothing;
    end if;
  exception when others then
    null;
  end;
  return new;
end;
$$;

-- When an invited account confirms its email, the inviter may have reached the goal. Never blocks a confirmation.
create function public.invite_confirmed()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_inviter uuid;
begin
  begin
    select i.inviter_id into v_inviter from public.invites i where i.invited_id = new.id;
    if v_inviter is not null then
      perform sixm_private.invite_enqueue(v_inviter);
    end if;
  exception when others then
    null;
  end;
  return new;
end;
$$;
revoke all on function public.invite_capture() from public, anon, authenticated;
revoke all on function public.invite_confirmed() from public, anon, authenticated;

create trigger sixm_invite_capture after insert on auth.users
  for each row execute function public.invite_capture();
create trigger sixm_invite_confirmed after update on auth.users
  for each row when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
  execute function public.invite_confirmed();

-- Invite figures for the admin account list. Server only, after the admin check.
create function public.admin_invite_counts(_ids uuid[])
returns table (account_id uuid, confirmed bigint, total bigint)
language sql stable security definer set search_path = '' as $$
  select i.inviter_id, count(*) filter (where u.email_confirmed_at is not null), count(*)
  from public.invites i
  join auth.users u on u.id = i.invited_id
  where i.inviter_id = any(_ids)
  group by i.inviter_id
$$;
revoke all on function public.admin_invite_counts(uuid[]) from public, anon, authenticated;
grant execute on function public.admin_invite_counts(uuid[]) to service_role;