# Feature access and partner enquiries

- Six platform features open one at a time from `public.feature_access`; names and paths in `src/lib/features.ts`. Each needs all three: `FeatureGate` on its page, `requireFeature()` on its server functions and `feature_allowed()` in its database rules. Why: a hidden page alone does not stop a direct call.
- `AdminTag` marks what only admins see because a feature is closed; it disappears when the feature opens. Always-admin controls use a plain "(Admin)".
- `feature_access_set` refuses to open `public_download` until a public launcher file is chosen; change that function together with the real file.
- After changes run rollback-only `supabase/tests/feature_access_selftest.sql` (`FEATURE_ACCESS_SELFTEST ... fail=0`).
- Guide texts live only in `src/lib/documentation.server.ts`. Why: closed guides must not ship in browser code.
- Partner enquiries: form in `components/partners/`, rules in `src/lib/partners.ts`, server logic in `partners.server.ts`; `partner_inquiries` has no client grants. Why: contact details stay private.
