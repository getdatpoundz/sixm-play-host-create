CREATE TABLE public.membership_plans (
  id text PRIMARY KEY CHECK (id ~ '^[a-z]{3,20}$'),
  name text NOT NULL CHECK (char_length(name) BETWEEN 2 AND 40),
  price_cents integer NOT NULL CHECK (price_cents BETWEEN 0 AND 10000000),
  slot_limit integer NOT NULL CHECK (slot_limit BETWEEN 2 AND 4096),
  slots_open_ended boolean NOT NULL DEFAULT false,
  license_limit integer CHECK (license_limit BETWEEN 1 AND 1000),
  public_listing boolean NOT NULL DEFAULT false,
  purchasable boolean NOT NULL DEFAULT false,
  sort integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON COLUMN public.membership_plans.license_limit IS 'NULL means the owner has not decided the limit yet; such a plan grants no extra licenses.';
GRANT SELECT ON public.membership_plans TO anon, authenticated;
GRANT ALL ON public.membership_plans TO service_role;
ALTER TABLE public.membership_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads the plan list" ON public.membership_plans FOR SELECT TO anon, authenticated USING (true);

INSERT INTO public.membership_plans (id, name, price_cents, slot_limit, slots_open_ended, license_limit, public_listing, purchasable, sort) VALUES
  ('starter', 'Starter', 0, 16, false, 1, false, true, 1),
  ('creator', 'Creator', 1900, 64, false, 1, true, false, 2),
  ('network', 'Network', 4900, 128, true, NULL, true, false, 3);

CREATE TABLE public.servers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$'),
  name text NOT NULL CHECK (char_length(name) BETWEEN 3 AND 60),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 2000),
  mode text NOT NULL CHECK (mode IN ('rp', 'freeroam', 'duo', 'squad')),
  region text NOT NULL DEFAULT '' CHECK (char_length(region) <= 40),
  language text NOT NULL DEFAULT '' CHECK (char_length(language) <= 40),
  seats integer NOT NULL,
  visibility text NOT NULL DEFAULT 'private' CHECK (visibility IN ('private', 'public')),
  discord_url text CHECK (discord_url ~ '^https://(discord\.gg|discord\.com/invite)/[A-Za-z0-9-]{2,32}$'),
  plan_id text NOT NULL DEFAULT 'starter' REFERENCES public.membership_plans(id),
  license_hint text CHECK (license_hint ~ '^[0-9a-f]{4}$'),
  license_issued_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT servers_seats_fit_mode CHECK (
    (mode IN ('rp', 'freeroam') AND seats BETWEEN 2 AND 32)
    OR (mode = 'duo' AND seats = 2)
    OR (mode = 'squad' AND seats = 4)
  )
);
CREATE INDEX servers_owner_id_idx ON public.servers (owner_id);
CREATE INDEX servers_plan_id_idx ON public.servers (plan_id);
GRANT SELECT ON public.servers TO authenticated;
GRANT ALL ON public.servers TO service_role;
ALTER TABLE public.servers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read their servers, admins read all" ON public.servers FOR SELECT TO authenticated
  USING (owner_id = (SELECT auth.uid()) OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));

CREATE TABLE public.server_licenses (
  server_id uuid PRIMARY KEY REFERENCES public.servers(id) ON DELETE CASCADE,
  verifier text NOT NULL UNIQUE CHECK (verifier ~ '^[0-9a-f]{64}$'),
  issued_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.server_licenses TO service_role;
ALTER TABLE public.server_licenses ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION public.server_create(
  _owner uuid, _slug text, _name text, _description text, _mode text, _region text, _language text,
  _seats integer, _discord text, _verifier text, _hint text
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  _limit integer;
  _count integer;
  _id uuid;
BEGIN
  IF _owner IS NULL THEN RETURN jsonb_build_object('ok', false, 'error', 'invalid'); END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('sixm_server_owner:' || _owner::text, 0));
  -- Every account is on Starter until memberships exist; a plan without a decided limit grants one license.
  SELECT coalesce(p.license_limit, 1) INTO _limit FROM public.membership_plans p WHERE p.id = 'starter';
  SELECT count(*) INTO _count FROM public.servers s WHERE s.owner_id = _owner;
  IF _count >= coalesce(_limit, 1) THEN RETURN jsonb_build_object('ok', false, 'error', 'limit'); END IF;
  BEGIN
    INSERT INTO public.servers (owner_id, slug, name, description, mode, region, language, seats, discord_url, plan_id, license_hint, license_issued_at)
    VALUES (_owner, _slug, _name, _description, _mode, _region, _language, _seats, _discord, 'starter', _hint, now())
    RETURNING id INTO _id;
    INSERT INTO public.server_licenses (server_id, verifier) VALUES (_id, _verifier);
  EXCEPTION
    WHEN unique_violation THEN RETURN jsonb_build_object('ok', false, 'error', 'slug');
    WHEN check_violation THEN RETURN jsonb_build_object('ok', false, 'error', 'invalid');
  END;
  RETURN jsonb_build_object('ok', true, 'id', _id);
END;
$$;
REVOKE ALL ON FUNCTION public.server_create(uuid, text, text, text, text, text, text, integer, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.server_create(uuid, text, text, text, text, text, text, integer, text, text, text) TO service_role;

CREATE FUNCTION public.server_license_rotate(_owner uuid, _server uuid, _verifier text, _hint text) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  UPDATE public.servers SET license_hint = _hint, license_issued_at = now(), updated_at = now()
   WHERE id = _server AND owner_id = _owner;
  IF NOT FOUND THEN RETURN false; END IF;
  INSERT INTO public.server_licenses (server_id, verifier) VALUES (_server, _verifier)
  ON CONFLICT (server_id) DO UPDATE SET verifier = excluded.verifier, issued_at = now();
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.server_license_rotate(uuid, uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.server_license_rotate(uuid, uuid, text, text) TO service_role;