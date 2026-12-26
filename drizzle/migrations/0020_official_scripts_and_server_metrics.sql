ALTER TABLE public.scripts ADD COLUMN is_official boolean NOT NULL DEFAULT false;
CREATE INDEX scripts_official_public_idx ON public.scripts(is_official, published_at DESC, id) WHERE status = 'approved';
CREATE FUNCTION public.script_official_set(_actor uuid, _script uuid, _official boolean) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
 IF _actor IS NULL OR NOT EXISTS(SELECT 1 FROM public.user_roles r WHERE r.user_id=_actor AND r.role='admin') THEN RETURN false; END IF;
 UPDATE public.scripts SET is_official=_official, updated_at=now() WHERE id=_script AND creator_id=_actor;
 RETURN FOUND;
END $$;
REVOKE ALL ON FUNCTION public.script_official_set(uuid,uuid,boolean) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.script_official_set(uuid,uuid,boolean) TO service_role;
CREATE TABLE public.server_metric_samples (
 server_id uuid NOT NULL REFERENCES public.servers(id) ON DELETE CASCADE,
 sampled_at timestamptz NOT NULL,
 active_players integer NOT NULL CHECK(active_players BETWEEN 0 AND 32),
 reserved_seats integer NOT NULL CHECK(reserved_seats BETWEEN 0 AND 32),
 capacity integer NOT NULL CHECK(capacity BETWEEN 0 AND 32),
 tick_rate integer,
 PRIMARY KEY(server_id,sampled_at)
);
REVOKE ALL ON public.server_metric_samples FROM PUBLIC,anon,authenticated;
GRANT ALL ON public.server_metric_samples TO service_role;
ALTER TABLE public.server_metric_samples ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.server_metric_capture() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE _bucket timestamptz;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.server_agent_sessions a WHERE a.server_id=NEW.server_id AND a.revoked_at IS NULL AND a.expires_at>now()) OR NEW.heartbeat_at < now()-interval '1 minute' OR NEW.heartbeat_at > now()+interval '1 minute' THEN RETURN NEW; END IF;
 _bucket := to_timestamp(floor(extract(epoch FROM NEW.heartbeat_at)/300)*300);
 INSERT INTO public.server_metric_samples(server_id,sampled_at,active_players,reserved_seats,capacity,tick_rate)
 VALUES(NEW.server_id,_bucket,NEW.active_players,NEW.reserved_seats,NEW.capacity,NEW.tick_rate) ON CONFLICT DO NOTHING;
 DELETE FROM public.server_metric_samples WHERE server_id=NEW.server_id AND sampled_at < now()-interval '7 days';
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.server_metric_capture() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER capture_server_metrics AFTER INSERT OR UPDATE ON public.server_status FOR EACH ROW EXECUTE FUNCTION public.server_metric_capture();
CREATE FUNCTION public.server_metrics(_actor uuid,_server uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
BEGIN
 IF NOT coalesce('activity'=ANY(public.server_access(_actor,_server)),false) THEN RETURN NULL; END IF;
 RETURN jsonb_build_object('samples',coalesce((SELECT jsonb_agg(jsonb_build_object('at',h.at,'reports',h.reports,'averagePlayers',h.avg_players,'peakPlayers',h.peak_players,'averageReserved',h.avg_reserved,'averageTick',h.avg_tick) ORDER BY h.at) FROM (
 SELECT date_trunc('hour',sampled_at) at,count(*) reports,round(avg(active_players),1) avg_players,max(active_players) peak_players,round(avg(reserved_seats),1) avg_reserved,round(avg(tick_rate),1) avg_tick FROM public.server_metric_samples WHERE server_id=_server AND sampled_at>=now()-interval '7 days' GROUP BY 1 ORDER BY 1 LIMIT 169
 ) h),'[]'::jsonb));
END $$;
REVOKE ALL ON FUNCTION public.server_metrics(uuid,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.server_metrics(uuid,uuid) TO service_role;