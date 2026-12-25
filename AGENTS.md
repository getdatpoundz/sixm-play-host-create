<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Landing page sections live in `src/components/landing/`, composed in `src/routes/index.tsx`. Why: keeps the route file readable as sections grow.
- Colors and fonts come only from the tokens and utilities in `src/styles.css`. Why: one place to restyle the brand.
- Sign-in state comes only from the single `AuthProvider` in `src/routes/__root.tsx` (`useAuth()`); account UI lives in `src/components/account/`, pure auth helpers in `src/lib/account.ts`. Why: one auth listener, and email-link handling must run before the auth client loads.
- Marketplace: UI in `src/components/marketplace/`, shared rules in `src/lib/marketplace.ts`, logic in `src/lib/marketplace.server.ts` behind `src/lib/marketplace.functions.ts`. Every marketplace write goes through those server functions; the browser only reads (and uploads files to its own storage folder). Why: review status and roles must never be settable by a client, including the launcher.

- Tester access: UI in `src/components/tester/`, admin upload in `components/admin/TesterBuild.tsx`, rules/server functions in `lib/tester*`. Discord consent/encryption lives in `lib/discord*`, its account UI in `components/account/`, callback in `api/public/discord`. One-use state binds account and browser; connections have no client grants. Only email-and-Discord-qualified invites queue; admin rechecks five and approves atomically. Stale invitees are re-checked only via server-only `discord_invite_recheck_claim`. Run rollback-only `supabase/tests/discord_beta_selftest.sql`. Downloads use the caller's session. Why: clients must not grant access, spoof membership or expose tokens and ZIPs.
- Signed tester releases: the active release exists only as a row in `public.tester_releases` (no client grants), written solely by `public.tester_release_activate` from `publishRelease` in `src/lib/tester.server.ts` after the admin check, manifest signature check and a streamed digest of the stored file read as that admin (`src/lib/tester-release.server.ts`). The launcher reads it through `public.sixm_windows_update()`. Release metadata is never a code constant; only the public verification key is in `src/lib/tester.ts`. After changing these rules, apply `supabase/tests/sixm_windows_update_selftest.sql` as a migration (`SIXM_UPDATE_SELFTEST ... fail=0`, rolls itself back). Why: a release must be impossible to activate without the owner's signature and a verified file.
- Documentation topics live in `src/lib/documentation.ts`, shared by the navigation and `/docs`. Why: guide titles, anchors and release status stay consistent.
- Public pages build their head tags with `pageHead()` from `src/lib/seo.ts` (fixed site address, canonical on leaf routes only); every route sets `staticData.sitemap`. Why: one canonical address and a sitemap that follows the router.
- Admin panel: UI in `src/components/admin/`, shared rules in `src/lib/admin.ts`, logic in `src/lib/admin.server.ts` behind `src/lib/admin.functions.ts`. Account data is read only through service-role-only database functions after the server has checked the admin role, and every account change is written to the admin log. Why: signup emails must never be reachable from the browser's own database access.
- Launcher backend: the only entry points are the `public.sixm_pair` (invitations), `public.sixm_reconnect` (reconnect mailbox), `public.sixm_turn_gate` (account and rate check for the TURN broker) and `public.sixm_friends` (friendships and presence) database functions, plus the `/api/public/sixm-turn` server route (logic in `src/lib/turn.server.ts`, which never logs and passes the caller's own token to the gate); after changing the reconnect part, apply `supabase/tests/sixm_reconnect_selftest.sql` the same way (`SIXM_RECONNECT_SELFTEST ... fail=0`, synthetic ids only). For `sixm_pair`: its tables live in the unexposed `sixm_private` schema with no grants, and the website has no code for it. After changing it, apply `supabase/tests/sixm_pair_selftest.sql` as a migration: it must fail with `SIXM_SELFTEST ... fail=0` (it rolls itself back). Why: offers hold network addresses and must never be readable outside the function.
- In-game admin tickets: only `public.sixm_admin_issue` (signed-in admins) and `public.sixm_admin_redeem` (yes/no, rechecks the issuer in `user_roles`); digests and counters live in `sixm_private`, no website code. After changes, apply `supabase/tests/sixm_admin_selftest.sql` as a migration (`SIXM_ADMIN_SELFTEST ... fail=0`). Why: tickets must be unreadable and work once.

- Account profiles: rules in `src/lib/profile.ts`, logic in `src/lib/profile.server.ts` behind `src/lib/profile.functions.ts`, UI in `src/components/account/`. `public.profiles` has no client write grants; each account reads only its own row and pictures (no read-all policy; friends lookups get a narrow function later), uploads a resized picture to its own folder of the private `avatars` storage, and the server writes the row for the verified session account. Why: names must stay unique and unspoofable for the launcher's friends list.
- Launcher friends: `public.sixm_friends(p_action, p_username, p_peer)` is the only entry point; friendships, presence and throttle counters live in `sixm_private` with no grants, keyed to `public.profiles` so they go with the account. A friend's picture is readable only through the `public.sixm_friend_avatar` storage rule (accepted friends, current picture only); never add a read-all rule on `profiles` or `avatars`, and the website has no friends code. After changing it, apply `supabase/tests/sixm_friends_selftest.sql` as a migration (`SIXM_FRIENDS_SELFTEST ... fail=0`, synthetic ids, rolls itself back). Why: names, pictures and presence must be visible to accepted friends only.

- Managed auth emails use the scaffolded `/lovable/email/auth/*` routes and templates in `src/lib/email-templates/`; retain all six action types and SDK verification. Email templates use literal inline brand colours and font stacks with system fallbacks because email clients do not support the site stylesheet. Why: branded mail must remain deliverable and readable without changing auth.

- Dashboard and servers: UI in `src/components/dashboard/`, rules in `src/lib/servers.ts`, logic in `servers.server.ts` behind `servers.functions.ts`; detailed rules in `src/components/dashboard/AGENTS.md`. Why: plans must never promise capacity or controls the runtime lacks.
