-- Phase 2: server agent sessions, status, verified players, command queue, staff, activity, favourites, public directory.
-- Every table is reachable only through the functions below; the website's server calls them after verifying the caller.

CREATE FUNCTION public.server_mode_max(_mode text) RETURNS integer
LANGUAGE sql IMMUTABLE SET search_path = ''
AS $$ SELECT CASE _mode WHEN 'duo' THEN 2 WHEN 'squad' THEN 4 ELSE 32 END $$;
REVOKE ALL ON FUNCTION public.server_mode_max(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.server_mode_max(text) TO service_role;

CREATE TABLE public.server_agent_sessions (
  server_id uuid PRIMARY KEY REFERENCES public.servers(id) ON DELETE CASCADE,
  token_digest text NOT NULL UNIQUE CHECK (token_digest ~ '^[0-9a-f]{64}$'),
  agent_version text NOT NULL CHECK (char_length(agent_version) <= 40),
  protocol integer NOT NULL CHECK (protocol = 1),
  capabilities text[] NOT NULL DEFAULT '{}' CHECK (capabilities <@ ARRAY['status', 'players', 'announce', 'kick']),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  window_start timestamptz NOT NULL DEFAULT now(),
  window_count integer NOT NULL DEFAULT 1
);
COMMENT ON TABLE public.server_agent_sessions IS 'One short-lived agent session per server. Only a digest of the session token is stored.';

CREATE TABLE public.server_status (
  server_id uuid PRIMARY KEY REFERENCES public.servers(id) ON DELETE CASCADE,
  heartbeat_at timestamptz NOT NULL,
  name text NOT NULL DEFAULT '' CHECK (char_length(name) <= 60),
  address text CHECK (address ~ '^[0-9]{1,3}(\.[0-9]{1,3}){3}:[0-9]{4,5}$'),
  active_players integer NOT NULL DEFAULT 0 CHECK (active_players BETWEEN 0 AND 32),
  reserved_seats integer NOT NULL DEFAULT 0 CHECK (reserved_seats BETWEEN 0 AND 32),
  capacity integer NOT NULL DEFAULT 0 CHECK (capacity BETWEEN 0 AND 32),
  tick_rate integer CHECK (tick_rate BETWEEN 1 AND 240),
  rooms jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(rooms) = 'array' AND jsonb_array_length(rooms) <= 3)
);

CREATE TABLE public.server_player_tickets (
  ticket_hash text PRIMARY KEY CHECK (ticket_hash ~ '^[0-9a-f]{64}$'),
  server_id uuid NOT NULL REFERENCES public.servers(id) ON DELETE CASCADE,
  account_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);
CREATE INDEX server_player_tickets_server_id_idx ON public.server_player_tickets (server_id);
CREATE INDEX server_player_tickets_account_id_idx ON public.server_player_tickets (account_id, created_at);
CREATE INDEX server_player_tickets_expires_at_idx ON public.server_player_tickets (expires_at);

CREATE TABLE public.server_players (
  server_id uuid NOT NULL REFERENCES public.servers(id) ON DELETE CASCADE,
  account_id uuid NOT NULL,
  verified_at timestamptz NOT NULL DEFAULT now(),
  seen_at timestamptz,
  online boolean NOT NULL DEFAULT false,
  roster_id integer CHECK (roster_id BETWEEN 0 AND 1000),
  ping integer CHECK (ping BETWEEN -1 AND 100000),
  PRIMARY KEY (server_id, account_id)
);
CREATE INDEX server_players_account_id_idx ON public.server_players (account_id);
COMMENT ON TABLE public.server_players IS 'Players whose own account proved, with a one-use ticket, that it is on this server. Keyed on the account id, never a name or roster id.';

CREATE TABLE public.server_commands (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  server_id uuid NOT NULL REFERENCES public.servers(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('announce', 'kick')),
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  requested_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  delivered_at timestamptz,
  deliveries integer NOT NULL DEFAULT 0,
  acked_at timestamptz,
  result text CHECK (result IN ('ok', 'failed', 'unsupported')),
  detail text NOT NULL DEFAULT '' CHECK (char_length(detail) <= 200)
);
CREATE INDEX server_commands_server_id_idx ON public.server_commands (server_id, created_at);

CREATE TABLE public.server_staff (
  server_id uuid NOT NULL REFERENCES public.servers(id) ON DELETE CASCADE,
  account_id uuid NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  permissions text[] NOT NULL CHECK (cardinality(permissions) BETWEEN 1 AND 6 AND permissions <@ ARRAY['players', 'announce', 'kick', 'settings', 'activity', 'staff']),
  status text NOT NULL DEFAULT 'invited' CHECK (status IN ('invited', 'active')),
  invited_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  accepted_at timestamptz,
  PRIMARY KEY (server_id, account_id)
);
CREATE INDEX server_staff_account_id_idx ON public.server_staff (account_id);

CREATE TABLE public.server_staff_attempts (
  account_id uuid NOT NULL,
  window_start timestamptz NOT NULL,
  hits integer NOT NULL DEFAULT 1,
  PRIMARY KEY (account_id, window_start)
);

CREATE TABLE public.server_activity (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  server_id uuid NOT NULL REFERENCES public.servers(id) ON DELETE CASCADE,
  actor_id uuid,
  kind text NOT NULL CHECK (char_length(kind) <= 40),
  detail text NOT NULL DEFAULT '' CHECK (char_length(detail) <= 200),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX server_activity_server_id_idx ON public.server_activity (server_id, created_at DESC);

CREATE TABLE public.server_favourites (
  account_id uuid NOT NULL,
  server_id uuid NOT NULL REFERENCES public.servers(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (account_id, server_id)
);
CREATE INDEX server_favourites_server_id_idx ON public.server_favourites (server_id);

GRANT ALL ON public.server_agent_sessions, public.server_status, public.server_player_tickets, public.server_players,
  public.server_commands, public.server_staff, public.server_staff_attempts, public.server_activity, public.server_favourites TO service_role;
GRANT USAGE ON SEQUENCE public.server_activity_id_seq TO service_role;
ALTER TABLE public.server_agent_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.server_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.server_player_tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.server_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.server_commands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.server_staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.server_staff_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.server_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.server_favourites ENABLE ROW LEVEL SECURITY;

-- Activity history, trimmed to 90 days per server as it is written.
CREATE FUNCTION public.server_log(_server uuid, _actor uuid, _kind text, _detail text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  DELETE FROM public.server_activity WHERE server_id = _server AND created_at < now() - interval '90 days';
  INSERT INTO public.server_activity (server_id, actor_id, kind, detail)
  VALUES (_server, _actor, left(_kind, 40), left(coalesce(_detail, ''), 200));
END;
$$;

-- The server a session token belongs to, or null when it is unknown, expired or revoked.
CREATE FUNCTION public.server_agent_session(_token_digest text) RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT a.server_id FROM public.server_agent_sessions a
    JOIN public.server_licenses l ON l.server_id = a.server_id
   WHERE a.token_digest = _token_digest AND a.revoked_at IS NULL AND a.expires_at > now()
$$;

-- True while a server has a live session and reported within the last 90 seconds.
CREATE FUNCTION public.server_online(_server uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.server_agent_sessions a
      JOIN public.server_status st ON st.server_id = a.server_id
      JOIN public.server_licenses l ON l.server_id = a.server_id
     WHERE a.server_id = _server AND a.revoked_at IS NULL AND a.expires_at > now()
       AND st.heartbeat_at > now() - interval '90 seconds')
$$;

CREATE FUNCTION public.server_agent_register(_verifier text, _token_digest text, _version text, _protocol integer, _capabilities text[]) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  _server uuid;
  _s public.servers%ROWTYPE;
  _old public.server_agent_sessions%ROWTYPE;
  _caps text[];
  _slots integer;
  _fresh boolean;
BEGIN
  IF _verifier IS NULL OR _verifier !~ '^[0-9a-f]{64}$' OR _token_digest IS NULL OR _token_digest !~ '^[0-9a-f]{64}$' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'unauthorized');
  END IF;
  SELECT l.server_id INTO _server FROM public.server_licenses l WHERE l.verifier = _verifier;
  IF _server IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'unauthorized'); END IF;
  IF _protocol IS DISTINCT FROM 1 THEN RETURN jsonb_build_object('ok', false, 'error', 'protocol'); END IF;
  SELECT * INTO _s FROM public.servers WHERE id = _server FOR UPDATE;
  SELECT * INTO _old FROM public.server_agent_sessions WHERE server_id = _server;
  _fresh := _old.server_id IS NULL OR _old.window_start < now() - interval '10 minutes';
  IF NOT _fresh AND _old.window_count >= 12 THEN RETURN jsonb_build_object('ok', false, 'error', 'rate_limit'); END IF;
  _caps := ARRAY(SELECT DISTINCT c FROM unnest(coalesce(_capabilities, '{}'::text[])) c
                  WHERE c = ANY (ARRAY['status', 'players', 'announce', 'kick']) ORDER BY c);
  IF NOT public.server_online(_server) THEN
    PERFORM public.server_log(_server, NULL, 'agent_connected', left(coalesce(_version, ''), 40));
  END IF;
  INSERT INTO public.server_agent_sessions AS a (server_id, token_digest, agent_version, protocol, capabilities, created_at, expires_at, revoked_at, window_start, window_count)
  VALUES (_server, _token_digest, left(coalesce(_version, ''), 40), 1, _caps, now(), now() + interval '1 hour', NULL, now(), 1)
  ON CONFLICT (server_id) DO UPDATE SET
    token_digest = excluded.token_digest, agent_version = excluded.agent_version, capabilities = excluded.capabilities,
    created_at = now(), expires_at = excluded.expires_at, revoked_at = NULL,
    window_start = CASE WHEN _fresh THEN now() ELSE a.window_start END,
    window_count = CASE WHEN _fresh THEN 1 ELSE a.window_count + 1 END;
  SELECT p.slot_limit INTO _slots FROM public.membership_plans p WHERE p.id = _s.plan_id;
  RETURN jsonb_build_object('ok', true, 'server_id', _server, 'slug', _s.slug, 'name', _s.name, 'mode', _s.mode,
    'capacity', least(coalesce(_slots, 0), public.server_mode_max(_s.mode), _s.seats),
    'capabilities', to_jsonb(_caps), 'expires_in', 3600, 'heartbeat_seconds', 30);
EXCEPTION WHEN unique_violation THEN
  RETURN jsonb_build_object('ok', false, 'error', 'unauthorized');
END;
$$;

CREATE FUNCTION public.server_agent_heartbeat(
  _token_digest text, _name text, _address text, _active integer, _reserved integer, _capacity integer, _tick integer, _rooms jsonb, _players jsonb
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  _server uuid;
  _last timestamptz;
  _max integer;
  _caps text[];
  _accepted integer := 0;
  _commands jsonb;
BEGIN
  _server := public.server_agent_session(_token_digest);
  IF _server IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'unauthorized'); END IF;
  PERFORM 1 FROM public.server_agent_sessions WHERE server_id = _server FOR UPDATE;
  SELECT st.heartbeat_at INTO _last FROM public.server_status st WHERE st.server_id = _server;
  IF _last > now() - interval '5 seconds' THEN RETURN jsonb_build_object('ok', false, 'error', 'rate_limit'); END IF;
  SELECT public.server_mode_max(s.mode) INTO _max FROM public.servers s WHERE s.id = _server;
  SELECT a.capabilities INTO _caps FROM public.server_agent_sessions a WHERE a.server_id = _server;

  INSERT INTO public.server_status AS st (server_id, heartbeat_at, name, address, active_players, reserved_seats, capacity, tick_rate, rooms)
  VALUES (
    _server, now(), left(coalesce(_name, ''), 60),
    CASE WHEN _address ~ '^[0-9]{1,3}(\.[0-9]{1,3}){3}:[0-9]{4,5}$' THEN _address END,
    least(greatest(coalesce(_active, 0), 0), _max), least(greatest(coalesce(_reserved, 0), 0), _max),
    least(greatest(coalesce(_capacity, 0), 0), _max),
    CASE WHEN _tick BETWEEN 1 AND 240 THEN _tick END,
    CASE WHEN jsonb_typeof(_rooms) = 'array' AND jsonb_array_length(_rooms) <= 3 THEN _rooms ELSE '[]'::jsonb END)
  ON CONFLICT (server_id) DO UPDATE SET heartbeat_at = excluded.heartbeat_at, name = excluded.name, address = excluded.address,
    active_players = excluded.active_players, reserved_seats = excluded.reserved_seats, capacity = excluded.capacity,
    tick_rate = excluded.tick_rate, rooms = excluded.rooms;

  -- Only accounts that proved themselves with a ticket are shown; anything else in the report is ignored.
  UPDATE public.server_players SET online = false WHERE server_id = _server AND online;
  DELETE FROM public.server_players WHERE server_id = _server AND coalesce(seen_at, verified_at) < now() - interval '30 days';
  IF 'players' = ANY (_caps) AND jsonb_typeof(_players) = 'array' THEN
    WITH reported AS (
      SELECT DISTINCT ON (x.account_id) x.account_id, x.roster_id, x.ping FROM (
        SELECT CASE WHEN e->>'account_id' ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN (e->>'account_id')::uuid END AS account_id,
               CASE WHEN e->>'roster_id' ~ '^[0-9]{1,3}$' THEN (e->>'roster_id')::integer END AS roster_id,
               CASE WHEN e->>'ping' ~ '^-?[0-9]{1,5}$' THEN greatest((e->>'ping')::integer, -1) END AS ping
          FROM jsonb_array_elements(_players) WITH ORDINALITY AS t(e, n) WHERE n <= 32
      ) x WHERE x.account_id IS NOT NULL
    ), marked AS (
      UPDATE public.server_players p SET online = true, seen_at = now(), roster_id = r.roster_id, ping = r.ping
        FROM reported r WHERE p.server_id = _server AND p.account_id = r.account_id
      RETURNING 1
    )
    SELECT count(*) INTO _accepted FROM marked;
  END IF;

  WITH due AS (
    SELECT c.id FROM public.server_commands c
     WHERE c.server_id = _server AND c.acked_at IS NULL AND c.expires_at > now()
     ORDER BY c.created_at LIMIT 10 FOR UPDATE
  ), sent AS (
    UPDATE public.server_commands c SET delivered_at = coalesce(c.delivered_at, now()), deliveries = c.deliveries + 1
      FROM due WHERE c.id = due.id
    RETURNING c.id, c.kind, c.payload, c.created_at
  )
  SELECT coalesce(jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'payload', payload) ORDER BY created_at), '[]'::jsonb) INTO _commands FROM sent;

  RETURN jsonb_build_object('ok', true, 'commands', _commands, 'players_accepted', _accepted, 'heartbeat_seconds', 30);
END;
$$;

-- The first acknowledgement is recorded; repeating it returns the recorded result and changes nothing.
CREATE FUNCTION public.server_agent_ack(_token_digest text, _command uuid, _result text, _detail text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  _server uuid;
  _c public.server_commands%ROWTYPE;
BEGIN
  _server := public.server_agent_session(_token_digest);
  IF _server IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'unauthorized'); END IF;
  IF _command IS NULL OR _result IS NULL OR _result NOT IN ('ok', 'failed', 'unsupported') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid');
  END IF;
  SELECT * INTO _c FROM public.server_commands WHERE id = _command AND server_id = _server FOR UPDATE;
  IF _c.id IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'not_found'); END IF;
  IF _c.acked_at IS NOT NULL THEN RETURN jsonb_build_object('ok', true, 'duplicate', true, 'result', _c.result); END IF;
  IF _c.expires_at <= now() THEN RETURN jsonb_build_object('ok', false, 'error', 'expired'); END IF;
  UPDATE public.server_commands SET acked_at = now(), result = _result, detail = left(coalesce(_detail, ''), 200) WHERE id = _command;
  PERFORM public.server_log(_server, NULL, 'command_' || _result, _c.kind);
  RETURN jsonb_build_object('ok', true, 'duplicate', false, 'result', _result);
END;
$$;

-- Consumes a player's one-use ticket for this server and records that account as verified here.
CREATE FUNCTION public.server_agent_verify_player(_token_digest text, _ticket_digest text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  _server uuid;
  _account uuid;
  _name text;
BEGIN
  _server := public.server_agent_session(_token_digest);
  IF _server IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'unauthorized'); END IF;
  IF _ticket_digest IS NULL OR _ticket_digest !~ '^[0-9a-f]{64}$' THEN RETURN jsonb_build_object('ok', false, 'error', 'invalid'); END IF;
  DELETE FROM public.server_player_tickets t
   WHERE t.ticket_hash = _ticket_digest AND t.server_id = _server AND t.expires_at > now()
  RETURNING t.account_id INTO _account;
  IF _account IS NULL OR NOT sixm_private.account_active(_account) THEN RETURN jsonb_build_object('ok', false, 'error', 'invalid'); END IF;
  INSERT INTO public.server_players (server_id, account_id) VALUES (_server, _account)
  ON CONFLICT (server_id, account_id) DO UPDATE SET verified_at = now();
  SELECT p.display_name INTO _name FROM public.profiles p WHERE p.user_id = _account;
  RETURN jsonb_build_object('ok', true, 'account_id', _account, 'display_name', _name);
END;
$$;

-- Launcher entry point: a signed-in player asks for a one-use, 60-second ticket bound to one server.
CREATE FUNCTION public.sixm_server_ticket(p_server uuid) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_ticket text;
BEGIN
  IF v_uid IS NULL OR p_server IS NULL OR NOT sixm_private.account_active(v_uid) THEN RETURN NULL; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.servers s WHERE s.id = p_server) THEN RETURN NULL; END IF;
  DELETE FROM public.server_player_tickets t WHERE t.ticket_hash IN (
    SELECT x.ticket_hash FROM public.server_player_tickets x WHERE x.expires_at <= now() ORDER BY x.expires_at LIMIT 200 FOR UPDATE SKIP LOCKED);
  PERFORM pg_advisory_xact_lock(hashtextextended('sixm_server_ticket:' || v_uid::text, 0));
  IF (SELECT count(*) FROM public.server_player_tickets t WHERE t.account_id = v_uid AND t.created_at > now() - interval '1 minute') >= 10 THEN
    RETURN NULL;
  END IF;
  v_ticket := encode(sha256(uuid_send(gen_random_uuid()) || uuid_send(gen_random_uuid()) || uuid_send(gen_random_uuid())), 'hex');
  INSERT INTO public.server_player_tickets (ticket_hash, server_id, account_id, expires_at)
  VALUES (encode(sha256(convert_to(v_ticket, 'UTF8')), 'hex'), p_server, v_uid, now() + interval '60 seconds');
  RETURN v_ticket;
END;
$$;

-- What an account may do on a server: every permission plus 'owner' for the owner, the granted ones for accepted staff, null otherwise.
CREATE FUNCTION public.server_access(_account uuid, _server uuid) RETURNS text[]
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT CASE WHEN s.owner_id = _account THEN ARRAY['owner', 'players', 'announce', 'kick', 'settings', 'activity', 'staff']
    ELSE (SELECT st.permissions FROM public.server_staff st WHERE st.server_id = s.id AND st.account_id = _account AND st.status = 'active') END
  FROM public.servers s WHERE s.id = _server AND _account IS NOT NULL
$$;

CREATE FUNCTION public.server_command_queue(_actor uuid, _server uuid, _kind text, _payload jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  _perms text[] := public.server_access(_actor, _server);
  _caps text[];
  _clean jsonb;
  _id uuid;
BEGIN
  IF _kind IS NULL OR _kind NOT IN ('announce', 'kick') THEN RETURN jsonb_build_object('ok', false, 'error', 'invalid'); END IF;
  IF _perms IS NULL OR NOT (_kind = ANY (_perms)) THEN RETURN jsonb_build_object('ok', false, 'error', 'forbidden'); END IF;
  PERFORM 1 FROM public.servers WHERE id = _server FOR UPDATE;
  IF NOT public.server_online(_server) THEN RETURN jsonb_build_object('ok', false, 'error', 'offline'); END IF;
  SELECT a.capabilities INTO _caps FROM public.server_agent_sessions a WHERE a.server_id = _server;
  IF NOT (_kind = ANY (_caps)) THEN RETURN jsonb_build_object('ok', false, 'error', 'unsupported'); END IF;
  IF _kind = 'announce' THEN
    IF char_length(btrim(coalesce(_payload->>'text', ''))) NOT BETWEEN 1 AND 200 THEN RETURN jsonb_build_object('ok', false, 'error', 'invalid'); END IF;
    _clean := jsonb_build_object('text', btrim(_payload->>'text'));
  ELSE
    IF coalesce(_payload->>'account_id', '') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       OR char_length(coalesce(_payload->>'reason', '')) > 120
       OR NOT EXISTS (SELECT 1 FROM public.server_players p WHERE p.server_id = _server AND p.online AND p.account_id = (_payload->>'account_id')::uuid) THEN
      RETURN jsonb_build_object('ok', false, 'error', 'invalid');
    END IF;
    _clean := jsonb_build_object('account_id', _payload->>'account_id', 'reason', btrim(coalesce(_payload->>'reason', '')));
  END IF;
  IF (SELECT count(*) FROM public.server_commands c WHERE c.server_id = _server AND c.acked_at IS NULL AND c.expires_at > now()) >= 20 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'limit');
  END IF;
  DELETE FROM public.server_commands WHERE server_id = _server AND created_at < now() - interval '30 days';
  INSERT INTO public.server_commands (server_id, kind, payload, requested_by, expires_at)
  VALUES (_server, _kind, _clean, _actor, now() + interval '5 minutes') RETURNING id INTO _id;
  PERFORM public.server_log(_server, _actor, 'command_queued', _kind);
  RETURN jsonb_build_object('ok', true, 'id', _id);
END;
$$;

-- Staff changes. Only the owner hands out or changes the 'staff' permission; a staff manager can grant only what they hold.
CREATE FUNCTION public.server_staff_action(_actor uuid, _server uuid, _action text, _target uuid, _username text, _permissions text[]) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  _perms text[] := public.server_access(_actor, _server);
  _owner uuid;
  _is_owner boolean;
  _clean text[];
  _row public.server_staff%ROWTYPE;
  _hits integer;
BEGIN
  IF _actor IS NULL OR _server IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'forbidden'); END IF;
  SELECT s.owner_id INTO _owner FROM public.servers s WHERE s.id = _server FOR UPDATE;
  IF _owner IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'forbidden'); END IF;
  _is_owner := _owner = _actor;

  IF _action = 'accept' THEN
    UPDATE public.server_staff SET status = 'active', accepted_at = now()
     WHERE server_id = _server AND account_id = _actor AND status = 'invited';
    IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'error', 'not_found'); END IF;
    PERFORM public.server_log(_server, _actor, 'staff_joined', '');
    RETURN jsonb_build_object('ok', true);
  END IF;

  -- Leaving or declining needs no permission.
  IF _action = 'remove' AND _target = _actor AND NOT _is_owner THEN
    DELETE FROM public.server_staff WHERE server_id = _server AND account_id = _actor;
    IF NOT FOUND THEN RETURN jsonb_build_object('ok', false, 'error', 'not_found'); END IF;
    PERFORM public.server_log(_server, _actor, 'staff_left', '');
    RETURN jsonb_build_object('ok', true);
  END IF;

  IF _perms IS NULL OR NOT ('staff' = ANY (_perms)) THEN RETURN jsonb_build_object('ok', false, 'error', 'forbidden'); END IF;

  IF _action IN ('invite', 'set') THEN
    _clean := ARRAY(SELECT DISTINCT p FROM unnest(coalesce(_permissions, '{}'::text[])) p ORDER BY p);
    IF cardinality(_clean) = 0 OR NOT (_clean <@ ARRAY['players', 'announce', 'kick', 'settings', 'activity', 'staff']) THEN
      RETURN jsonb_build_object('ok', false, 'error', 'invalid');
    END IF;
    IF NOT _is_owner AND ('staff' = ANY (_clean) OR NOT (_clean <@ _perms)) THEN RETURN jsonb_build_object('ok', false, 'error', 'forbidden'); END IF;
  END IF;

  IF _action = 'invite' THEN
    DELETE FROM public.server_staff_attempts WHERE account_id = _actor AND window_start < now() - interval '1 hour';
    INSERT INTO public.server_staff_attempts AS r (account_id, window_start, hits)
    VALUES (_actor, to_timestamp(floor(extract(epoch FROM now()) / 600) * 600), 1)
    ON CONFLICT (account_id, window_start) DO UPDATE SET hits = r.hits + 1 RETURNING r.hits INTO _hits;
    IF _hits > 20 THEN RETURN jsonb_build_object('ok', false, 'error', 'rate_limit'); END IF;
    IF _username IS NULL OR (_username COLLATE "C") !~ '^[A-Za-z0-9_-]{3,20}$' THEN RETURN jsonb_build_object('ok', false, 'error', 'not_found'); END IF;
    SELECT p.user_id INTO _target FROM public.profiles p WHERE lower(p.display_name) = lower(_username);
    IF _target IS NULL OR NOT sixm_private.account_active(_target) THEN RETURN jsonb_build_object('ok', false, 'error', 'not_found'); END IF;
    IF _target = _owner OR _target = _actor THEN RETURN jsonb_build_object('ok', false, 'error', 'self'); END IF;
    IF EXISTS (SELECT 1 FROM public.server_staff st WHERE st.server_id = _server AND st.account_id = _target) THEN
      RETURN jsonb_build_object('ok', false, 'error', 'exists');
    END IF;
    IF (SELECT count(*) FROM public.server_staff st WHERE st.server_id = _server) >= 20 THEN RETURN jsonb_build_object('ok', false, 'error', 'limit'); END IF;
    INSERT INTO public.server_staff (server_id, account_id, permissions, invited_by) VALUES (_server, _target, _clean, _actor);
    PERFORM public.server_log(_server, _actor, 'staff_invited', array_to_string(_clean, ', '));
    RETURN jsonb_build_object('ok', true);
  END IF;

  SELECT * INTO _row FROM public.server_staff WHERE server_id = _server AND account_id = _target FOR UPDATE;
  IF _row.account_id IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'not_found'); END IF;
  IF NOT _is_owner AND 'staff' = ANY (_row.permissions) THEN RETURN jsonb_build_object('ok', false, 'error', 'forbidden'); END IF;

  IF _action = 'set' THEN
    UPDATE public.server_staff SET permissions = _clean WHERE server_id = _server AND account_id = _target;
    PERFORM public.server_log(_server, _actor, 'staff_changed', array_to_string(_clean, ', '));
    RETURN jsonb_build_object('ok', true);
  ELSIF _action = 'remove' THEN
    DELETE FROM public.server_staff WHERE server_id = _server AND account_id = _target;
    PERFORM public.server_log(_server, _actor, 'staff_removed', '');
    RETURN jsonb_build_object('ok', true);
  END IF;
  RETURN jsonb_build_object('ok', false, 'error', 'invalid');
END;
$$;

-- The public server list: approved fields only, and only servers that are public, on a plan with public listing and reporting now.
CREATE FUNCTION public.server_directory(p_slug text DEFAULT NULL) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT coalesce(jsonb_agg(jsonb_build_object(
      'id', x.id, 'slug', x.slug, 'name', x.name, 'description', x.description, 'mode', x.mode, 'region', x.region,
      'language', x.language, 'discord_url', x.discord_url, 'address', x.address,
      'players', least(x.active_players, x.cap), 'reserved', least(x.reserved_seats, x.cap - least(x.active_players, x.cap)),
      'capacity', x.cap, 'rooms', x.rooms, 'version', x.agent_version
    ) ORDER BY least(x.active_players, x.cap) DESC, lower(x.name), x.id), '[]'::jsonb)
  FROM (
    SELECT s.id, s.slug, s.name, s.description, s.mode, s.region, s.language, s.discord_url, st.address, st.active_players,
           st.reserved_seats, st.rooms, a.agent_version,
           least(p.slot_limit, public.server_mode_max(s.mode), s.seats, st.capacity) AS cap
      FROM public.servers s
      JOIN public.membership_plans p ON p.id = s.plan_id AND p.public_listing
      JOIN public.server_licenses l ON l.server_id = s.id
      JOIN public.server_agent_sessions a ON a.server_id = s.id AND a.revoked_at IS NULL AND a.expires_at > now()
      JOIN public.server_status st ON st.server_id = s.id AND st.heartbeat_at > now() - interval '90 seconds'
     WHERE s.visibility = 'public' AND (p_slug IS NULL OR s.slug = p_slug)
     ORDER BY st.active_players DESC, s.id
     LIMIT 200
  ) x
$$;

-- Replacing a license now also ends the server's current agent session.
CREATE OR REPLACE FUNCTION public.server_license_rotate(_owner uuid, _server uuid, _verifier text, _hint text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  UPDATE public.servers SET license_hint = _hint, license_issued_at = now(), updated_at = now()
   WHERE id = _server AND owner_id = _owner;
  IF NOT FOUND THEN RETURN false; END IF;
  INSERT INTO public.server_licenses (server_id, verifier) VALUES (_server, _verifier)
  ON CONFLICT (server_id) DO UPDATE SET verifier = excluded.verifier, issued_at = now();
  DELETE FROM public.server_agent_sessions WHERE server_id = _server;
  PERFORM public.server_log(_server, _owner, 'license_replaced', '');
  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.server_log(uuid, uuid, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.server_agent_session(text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.server_online(uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.server_agent_register(text, text, text, integer, text[]) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.server_agent_heartbeat(text, text, text, integer, integer, integer, integer, jsonb, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.server_agent_ack(text, uuid, text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.server_agent_verify_player(text, text) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.server_access(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.server_command_queue(uuid, uuid, text, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.server_staff_action(uuid, uuid, text, uuid, text, text[]) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.server_license_rotate(uuid, uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.server_log(uuid, uuid, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.server_agent_session(text) TO service_role;
GRANT EXECUTE ON FUNCTION public.server_online(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.server_agent_register(text, text, text, integer, text[]) TO service_role;
GRANT EXECUTE ON FUNCTION public.server_agent_heartbeat(text, text, text, integer, integer, integer, integer, jsonb, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.server_agent_ack(text, uuid, text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.server_agent_verify_player(text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.server_access(uuid, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.server_command_queue(uuid, uuid, text, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.server_staff_action(uuid, uuid, text, uuid, text, text[]) TO service_role;
GRANT EXECUTE ON FUNCTION public.server_license_rotate(uuid, uuid, text, text) TO service_role;

REVOKE ALL ON FUNCTION public.sixm_server_ticket(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.sixm_server_ticket(uuid) TO authenticated;
REVOKE ALL ON FUNCTION public.server_directory(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.server_directory(text) TO anon, authenticated, service_role;