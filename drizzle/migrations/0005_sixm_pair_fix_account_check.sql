create or replace function public.sixm_pair(p_action text, p_code text, p_payload text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  c_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  c_bytes constant integer[] := array[0, 1, 2, 3, 4, 5, 10, 11];
  c_invalid constant jsonb := pg_catalog.jsonb_build_object('state', 'invalid');
  c_limited constant jsonb := pg_catalog.jsonb_build_object('state', 'limited');
  c_unavailable constant jsonb := pg_catalog.jsonb_build_object('state', 'unavailable');
  v_uid uuid := auth.uid();
  v_now timestamptz := pg_catalog.now();
  v_code_ok boolean;
  v_payload_ok boolean;
  v_code text;
  v_text text;
  v_raw bytea;
  v_byte integer;
  v_try integer;
begin
  if v_uid is null then
    return c_unavailable;
  end if;

  if not exists (
    select 1 from auth.users u
    where u.id = v_uid
      and u.deleted_at is null
      and (u.email_confirmed_at is not null or u.phone_confirmed_at is not null)
      and (u.banned_until is null or u.banned_until <= v_now)
      and u.is_anonymous is not true
  ) then
    return c_unavailable;
  end if;

  perform sixm_private.pair_purge();

  if p_action is null or p_code is null or p_payload is null then
    if not sixm_private.pair_hit(v_uid, 'other', 20) then
      return c_limited;
    end if;
    return c_invalid;
  end if;

  v_code_ok := (p_code collate "C") ~ '^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$';
  v_payload_ok := pg_catalog.char_length(p_payload) between 7 and 16384
    and (p_payload collate "C") ~ '^SIXM1-[A-Za-z0-9_-]+$';

  if p_action = 'create' then
    if not sixm_private.pair_hit(v_uid, 'create', 5) then
      return c_limited;
    end if;
    if p_code <> '' or not v_payload_ok then
      return c_invalid;
    end if;

    delete from sixm_private.pair_invites i where i.host_id = v_uid;

    for v_try in 1..6 loop
      v_raw := pg_catalog.uuid_send(pg_catalog.gen_random_uuid());
      v_code := '';
      foreach v_byte in array c_bytes loop
        v_code := v_code || pg_catalog.substr(c_alphabet, (pg_catalog.get_byte(v_raw, v_byte) & 31) + 1, 1);
      end loop;
      begin
        insert into sixm_private.pair_invites (code, host_id, offer, created_at, expires_at)
        values (v_code, v_uid, p_payload, v_now, v_now + interval '5 minutes');
        return pg_catalog.jsonb_build_object('state', 'created', 'code', v_code);
      exception when unique_violation then
        delete from sixm_private.pair_invites i where i.host_id = v_uid;
      end;
    end loop;
    return c_unavailable;

  elsif p_action = 'guest' then
    if not sixm_private.pair_hit(v_uid, 'guest', 10) then
      return c_limited;
    end if;
    if p_payload <> '' or not v_code_ok then
      return c_invalid;
    end if;

    update sixm_private.pair_invites i
    set guest_id = v_uid
    where i.code = p_code
      and i.expires_at > v_now
      and i.host_id <> v_uid
      and (i.guest_id is null or i.guest_id = v_uid)
      and i.offer is not null
    returning i.offer into v_text;
    if not found then
      return c_invalid;
    end if;
    return pg_catalog.jsonb_build_object('state', 'offer', 'payload', v_text);

  elsif p_action = 'reply' then
    if not sixm_private.pair_hit(v_uid, 'reply', 10) then
      return c_limited;
    end if;
    if not v_code_ok or not v_payload_ok then
      return c_invalid;
    end if;

    update sixm_private.pair_invites i
    set answer = p_payload, offer = null
    where i.code = p_code
      and i.expires_at > v_now
      and i.guest_id = v_uid
      and i.answer is null;
    if not found then
      return c_invalid;
    end if;
    return pg_catalog.jsonb_build_object('state', 'sent');

  elsif p_action = 'poll' then
    if not sixm_private.pair_hit(v_uid, 'poll', 45) then
      return c_limited;
    end if;

    if v_code_ok and p_payload = '' then
      delete from sixm_private.pair_invites i
      where i.code = p_code
        and i.host_id = v_uid
        and i.expires_at > v_now
        and i.answer is not null
      returning i.answer into v_text;
      if found then
        return pg_catalog.jsonb_build_object('state', 'answer', 'payload', v_text);
      end if;
      if exists (
        select 1 from sixm_private.pair_invites i
        where i.code = p_code and i.host_id = v_uid and i.expires_at > v_now
      ) then
        return pg_catalog.jsonb_build_object('state', 'waiting');
      end if;
    end if;

    if not sixm_private.pair_hit(v_uid, 'poll_invalid', 10) then
      return c_limited;
    end if;
    return c_invalid;

  elsif p_action = 'close' then
    if not sixm_private.pair_hit(v_uid, 'close', 20) then
      return c_limited;
    end if;
    if p_payload <> '' or not v_code_ok then
      return c_invalid;
    end if;
    delete from sixm_private.pair_invites i where i.code = p_code and i.host_id = v_uid;
    return pg_catalog.jsonb_build_object('state', 'closed');
  end if;

  if not sixm_private.pair_hit(v_uid, 'other', 20) then
    return c_limited;
  end if;
  return c_invalid;
exception when others then
  return c_unavailable;
end;
$$;

revoke all on function public.sixm_pair(text, text, text) from public, anon, service_role;
grant execute on function public.sixm_pair(text, text, text) to authenticated;