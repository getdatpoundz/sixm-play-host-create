create function public.admin_beta_tickets(_ids uuid[])
returns table (account_id uuid, tickets integer) language sql stable security definer set search_path = '' as $$
  select t.user_id, t.base + t.bonus + t.referrals from sixm_private.beta_ticket_parts t where t.user_id = any(_ids)
$$;
revoke all on function public.admin_beta_tickets(uuid[]) from public, anon, authenticated;
grant execute on function public.admin_beta_tickets(uuid[]) to service_role;