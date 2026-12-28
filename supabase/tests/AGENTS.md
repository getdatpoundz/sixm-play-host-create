# Database-only launcher functions

- Private matchmaker: only `public.sixm_rp_link` (sole admin hosts, one accepted friend joins); short-lived signalling in `sixm_private.rp_link_*`, no website code. After changes, apply `supabase/tests/sixm_rp_link_selftest.sql` as a migration (`SIXM_RP_LINK_SELFTEST ... fail=0`). Why: offers hold network addresses.
- In-game admin tickets: only `public.sixm_admin_issue` (signed-in admins) and `public.sixm_admin_redeem` (yes/no, rechecks the issuer in `user_roles`); digests and counters live in `sixm_private`, no website code. After changes, apply `supabase/tests/sixm_admin_selftest.sql` as a migration (`SIXM_ADMIN_SELFTEST ... fail=0`). Why: tickets must be unreadable and work once.
