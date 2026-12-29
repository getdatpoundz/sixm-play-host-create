# Live visits and activity log

- Visits: `VisitReporter` in the root posts to `/api/visit`; rules in `src/lib/activity.ts`, logic in `activity.server.ts`. Rows live in `sixm_private.site_visits`: random in-memory id, page, device type, country; never an account, IP address, browser string or query. Only published origins count. Why: visitors stay anonymous and nothing is saved on their device.
- The log is read from the existing tables by service-only `admin_activity`; only events without their own timestamp (Discord changes) get a log row, and that trigger never raises. Why: no second copy to keep in step, and logging must not block a member.
- After changes apply `supabase/tests/site_activity_selftest.sql` as a migration (`SITE_ACTIVITY_SELFTEST ... fail=0`, rolls itself back).
