# Dashboard and servers

- Servers, plans and licenses are written only by the server functions in `src/lib/servers.functions.ts`; creation and license replacement go through the service-role-only `public.server_create` / `public.server_license_rotate`. Only a license fingerprint is stored. Why: licenses must be unreadable after issue.
- Seat counts always pass through `effectiveCapacity` (plan, mode and configured seats). Why: a plan must never raise capacity above what SIXM runs.
- Anything the game runtime does not support is shown with the shared `StatusBadge` and a reason, never as a working control.
- Server reads filter on the caller's own account explicitly. Why: admins can read every server through the database rule.
- After changing these rules, apply `supabase/tests/servers_selftest.sql` as a migration (`SERVERS_SELFTEST ... fail=0`, rolls itself back).
