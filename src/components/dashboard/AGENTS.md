# Dashboard and servers

- Servers, plans and licenses are written only by the server functions in `src/lib/servers.functions.ts`; creation and license replacement go through the service-role-only `public.server_create` / `public.server_license_rotate`. Only a license fingerprint is stored. Why: licenses must be unreadable after issue.
- Seat counts always pass through `effectiveCapacity` (plan, mode and configured seats). Why: a plan must never raise capacity above what SIXM runs.
- Anything the game runtime does not support is shown with the shared `StatusBadge` and a reason, never as a working control.
- Owner lists filter on the caller explicitly; management checks `server_access` for accepted per-server staff. Platform admin never grants server staff access. Why: tenant boundaries must hold independently of platform roles.
- After changing these rules, apply `supabase/tests/servers_selftest.sql` as a migration (`SERVERS_SELFTEST ... fail=0`, rolls itself back).
- The outbound agent API is `/api/public/sixm-agent/v1/*`, with client-safe rules in `src/lib/agent.ts` and server-only handling in `agent.server.ts`; its contract is `docs/server-agent-v1.md`. Agent writes use service-only RPCs, sessions/licenses store digests, player mappings need one-use caller-issued tickets, and commands finish only on acknowledgement. Why: game traffic and impersonated accounts must never reach the website.
- After agent/staff changes, run rollback-only `supabase/tests/server_agent_selftest.sql` (`SERVER_AGENT_SELFTEST ... fail=0`). Public discovery uses only `server_directory`; never read all server rows or publish rosters. Why: stale/private servers and player identities must stay private.
