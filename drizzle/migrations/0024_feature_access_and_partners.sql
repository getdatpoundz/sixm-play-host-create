CREATE TABLE public.feature_access (
  feature text PRIMARY KEY CHECK (feature IN ('marketplace', 'server_hosting', 'server_browser', 'documentation', 'developer_tools', 'public_download')),
  is_public boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid
);
GRANT SELECT (feature, is_public) ON public.feature_access TO anon, authenticated;
GRANT ALL ON public.feature_access TO service_role;
ALTER TABLE public.feature_access ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone sees which features are open" ON public.feature_access FOR SELECT TO anon, authenticated USING (true);
INSERT INTO public.feature_access (feature) VALUES
  ('marketplace'), ('server_hosting'), ('server_browser'), ('documentation'), ('developer_tools'), ('public_download');

-- The signed-in caller (or a visitor) may use a feature when it is public or the caller is an admin. A missing row means closed.
CREATE FUNCTION public.feature_allowed(_feature text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.feature_access f WHERE f.feature = _feature
    AND (f.is_public OR EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = auth.uid() AND r.role = 'admin')))
$$;
REVOKE ALL ON FUNCTION public.feature_allowed(text) FROM public;
GRANT EXECUTE ON FUNCTION public.feature_allowed(text) TO anon, authenticated, service_role;

-- Same rule for a stored account, used where the caller is a server agent instead of a person.
CREATE FUNCTION public.feature_allowed_for(_account uuid, _feature text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.feature_access f WHERE f.feature = _feature
    AND (f.is_public OR EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = _account AND r.role = 'admin')))
$$;
REVOKE ALL ON FUNCTION public.feature_allowed_for(uuid, text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.feature_allowed_for(uuid, text) TO service_role;

CREATE FUNCTION public.feature_access_set(_admin uuid, _email text, _feature text, _public boolean) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
DECLARE
  _current boolean;
BEGIN
  IF _admin IS NULL OR _public IS NULL OR NOT EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = _admin AND r.role = 'admin') THEN
    RETURN 'forbidden';
  END IF;
  SELECT f.is_public INTO _current FROM public.feature_access f WHERE f.feature = _feature FOR UPDATE;
  IF _current IS NULL THEN RETURN 'unknown'; END IF;
  -- No public launcher file has been chosen yet, so this feature cannot be opened.
  IF _feature = 'public_download' AND _public THEN RETURN 'no_file'; END IF;
  IF _current = _public THEN RETURN 'ok'; END IF;
  UPDATE public.feature_access SET is_public = _public, updated_at = now(), updated_by = _admin WHERE feature = _feature;
  INSERT INTO public.admin_actions (admin_id, admin_email, action, target_user_id, target_email)
  VALUES (_admin, coalesce(_email, ''), CASE WHEN _public THEN 'open_feature' ELSE 'close_feature' END, _admin, _feature);
  RETURN 'ok';
END $$;
REVOKE ALL ON FUNCTION public.feature_access_set(uuid, text, text, boolean) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.feature_access_set(uuid, text, text, boolean) TO service_role;

ALTER POLICY "Visitors read approved scripts" ON public.scripts USING ((SELECT public.feature_allowed('marketplace')) AND status = 'approved');
ALTER POLICY "Members read approved, own and admin-visible scripts" ON public.scripts USING (
  (SELECT public.feature_allowed('marketplace')) AND (status = 'approved' OR creator_id = (SELECT auth.uid()) OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))));
ALTER POLICY "Visitors read approved versions" ON public.script_versions USING (
  (SELECT public.feature_allowed('marketplace')) AND status = 'approved' AND script_id IN (SELECT id FROM public.scripts WHERE status = 'approved'));
ALTER POLICY "Members read approved, own and admin-visible versions" ON public.script_versions USING (
  (SELECT public.feature_allowed('marketplace')) AND (
    (status = 'approved' AND script_id IN (SELECT id FROM public.scripts WHERE status = 'approved'))
    OR script_id IN (SELECT id FROM public.scripts WHERE creator_id = (SELECT auth.uid()))
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))));
ALTER POLICY "Visitors read creators of approved scripts" ON public.creators USING (
  (SELECT public.feature_allowed('marketplace')) AND user_id IN (SELECT creator_id FROM public.scripts WHERE status = 'approved'));
ALTER POLICY "Members read listed creators, themselves and admin-visible crea" ON public.creators USING (
  (SELECT public.feature_allowed('marketplace')) AND (
    user_id IN (SELECT creator_id FROM public.scripts WHERE status = 'approved')
    OR user_id = (SELECT auth.uid()) OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))));
ALTER POLICY "Members read their own library" ON public.script_downloads USING ((SELECT public.feature_allowed('marketplace')) AND user_id = (SELECT auth.uid()));
ALTER POLICY "Creators upload script files to their own folder" ON storage.objects WITH CHECK (
  bucket_id = 'script-files' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text AND (SELECT public.feature_allowed('marketplace')));
ALTER POLICY "Owners read their servers, admins read all" ON public.servers USING (
  (SELECT public.feature_allowed('server_hosting')) AND (owner_id = (SELECT auth.uid()) OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))));
ALTER POLICY "Anyone reads the plan list" ON public.membership_plans USING ((SELECT public.feature_allowed('server_hosting')));

CREATE OR REPLACE FUNCTION public.server_directory(p_slug text DEFAULT NULL::text) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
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
     WHERE (SELECT public.feature_allowed('server_browser')) AND s.visibility = 'public' AND (p_slug IS NULL OR s.slug = p_slug)
     ORDER BY st.active_players DESC, s.id
     LIMIT 200
  ) x
$$;

CREATE OR REPLACE FUNCTION public.server_agent_session(_token_digest text) RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT a.server_id FROM public.server_agent_sessions a
    JOIN public.server_licenses l ON l.server_id = a.server_id
    JOIN public.servers s ON s.id = a.server_id
   WHERE a.token_digest = _token_digest AND a.revoked_at IS NULL AND a.expires_at > now()
     AND public.feature_allowed_for(s.owner_id, 'server_hosting')
$$;

CREATE OR REPLACE FUNCTION public.server_agent_register(_verifier text, _token_digest text, _version text, _protocol integer, _capabilities text[]) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO '' AS $$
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
  IF NOT public.feature_allowed_for(_s.owner_id, 'server_hosting') THEN RETURN jsonb_build_object('ok', false, 'error', 'forbidden'); END IF;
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

CREATE TABLE public.partner_inquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 100),
  email text NOT NULL CHECK (length(email) BETWEEN 3 AND 254),
  kind text NOT NULL CHECK (kind IN ('server_owner', 'rp_community', 'developer', 'content_creator')),
  community text NOT NULL CHECK (length(community) BETWEEN 1 AND 120),
  link text CHECK (length(link) <= 300),
  message text NOT NULL CHECK (length(message) BETWEEN 1 AND 2000),
  status text NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'accepted', 'declined')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid
);
CREATE INDEX partner_inquiries_created_idx ON public.partner_inquiries (created_at DESC, id);
GRANT ALL ON public.partner_inquiries TO service_role;
REVOKE ALL ON public.partner_inquiries FROM anon, authenticated;
ALTER TABLE public.partner_inquiries ENABLE ROW LEVEL SECURITY;