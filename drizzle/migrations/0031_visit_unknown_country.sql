create or replace function public.site_visit_ping(_id uuid, _path text, _device text, _country text, _leave boolean) returns void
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
  values (_id, left(_path, 200), left(_path, 200), _device, nullif(_country, ''))
  on conflict (id) do nothing;
  delete from sixm_private.site_visits where seen_at < now() - interval '7 days';
end $function$;