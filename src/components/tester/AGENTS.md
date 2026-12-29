# Beta tickets, Discord bonus and welcome steps

- `sixm_private.beta_ticket_parts` is the only ticket calculation (account + at most one switchable Discord bonus + qualified referrals). The page (`public.beta_account()`), the pool, the draw and admin all read it; the weighted draw is `public.beta_draw_run`. A draw selects, an admin approves. Why: the number shown must be the number drawn.
- `public.beta_tickets()` keeps its answer without the bonus for the previously published page. Why: that page rejects any other total.
- While the bonus is off no text may promise it: everything about it depends on `bonusEnabled`, and public pages and emails never mention it. Why: they cannot follow the switch.
- `src/lib/discord-bot.server.ts` joins consenting members without sending roles and touches only `DISCORD_VERIFIED_ROLE_ID`, which it refuses when the role has permissions. Why: a role given on joining skips the server's rules screen.
- Role changes come from a trigger on `discord_links` and wait in `sixm_private.discord_role_sync` until Discord confirms them; `/api/public/discord/sync` (cron secret) retries. Why: a removal must survive the connection it belonged to.
- "Join Discord" is the only Discord step and button: it links and joins. "Change Discord account" runs the same flow; `connect` in `src/lib/discord.server.ts` replaces the link in one write, so a failed or cancelled change keeps the old one. Why: a wrong account must be easy to correct without losing anything.
- `guilds.join` is requested only when the bot token exists, and token renewal requires only the older permissions. Why: Discord refuses it without a bot, and earlier connections lack it.
- `/welcome` (`src/components/welcome/`) is for accounts created after `beta_onboarding_start`; steps are saved only through `beta_onboarding_save`. Why: existing accounts are never interrupted.
