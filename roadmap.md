# Roadmap

- [x] Growth focus: Partnerships page and enquiries, six individually openable features with server and database checks, "(Admin)" labels (188+ app tests, 40 feature database checks)
- [ ] Growth focus follow-up: owner checks a real admin sign-in in the preview; choose a public launcher file before Public Download can open
- [x] #101 draft refresh: preserve beta signup/confirmation/resend fixes alongside updated menus and styling. All 178 tests across 19 files, platform typecheck and production build pass. No live changes or emails.

Approved plan: .lovable/plan/sixm-ecosystem-expansion-2026-12-25.md. Owner publishes; no live payments; business country unset and configurable.

- [x] Phase 1: dashboard, server setup, admin-configurable plans, server records, licenses, documentation corrections
- [ ] Phase 1 leftovers: server logo/banner upload; signed-in dashboard pages checked with a real account (waits on the owner signing in to the preview)
- [ ] Legacy regression fixtures: admin cleanup and tester release tests need isolated fixtures (existing test assumptions fail against current data; services untouched)
- [x] Phase 2 cloud support: agent API/specification, management pages, accepted scoped staff, server browser and favourites
- [ ] Phase 2 external verification: connect a real agent maintained by the runtime team and exercise signed-in owner/staff pages (waits on runtime agent support and owner sign-in)
- [ ] Phase 3: test billing, webshops, paid marketplace (waits on business country; checked 25 Dec: built-in payments cover subscriptions in test mode, seller payouts/commission splits are not documented)
- [x] Phase 4.1: FiveM import check at /fivem-import (in-browser report; no conversion)
- [x] Phase 4.2: official SIXM Marketplace section, secure designation of an admin’s own team packages, private sampled agent statistics; 29 focused + 124 server/agent database checks, desktop/mobile Marketplace and signed-out guards verified
- [ ] Phase 4.2 external verification: genuine official ZIP from the owner; signed-in admin designation and owner/staff statistics with a real runtime agent (waits on owner packages/sign-in and runtime agent support)
- [ ] Phase 4 rest: Studio preview; Core listings wait on genuine packages, partner links on real partners
- [x] Beta ticket draw replaces the five-invite gate (75 draw + 26 Discord database checks, 137 app tests)
- [ ] Beta draw follow-up: check /tester and /admin visually on desktop and mobile; after publishing, remove the deprecated `invite_progress` and `discord_invite_progress` functions

- [x] Unified /account: two cards, milestone display and legacy redirects; 194 app tests, desktop/mobile simulated-account browser checks and 86 rollback-only beta database checks passed. Real account sign-in and email/Discord round trip remain owner checks.

Approved plan: Discord-steg, profilmilstolpe och bonuslott (2026-12-29). Built in its draft.

- [x] Discord optional again; one ticket calculation for page, draw and admin; bonus switch (Admin), on; /welcome steps; profile milestone on /account (234 app tests, 101 draw + 45 Discord database checks, 23 simulated account states on desktop and mobile)
- [x] Bot token and SIXM Verified role ID saved; read-only Discord check found the configured role with no permissions and not managed
- [ ] Owner checks: bot role hierarchy and permissions, ask Discord about rewarding joins before publishing
- [ ] After publishing: create the hourly schedule `sixm-discord-sync` (hourly at minute 51 UTC; POST /api/public/discord/sync, empty body); no draw before publishing
- [ ] Owner check: a real confirmation email and a real Discord connection from start to finish
- [x] One "Join Discord" step that also links the account, automatic re-check on return, and "Change Discord account" (239 app tests, 49 Discord database checks, 28 simulated account states on desktop and mobile)
- [ ] Owner check: change between two real Discord accounts and see the SIXM Verified role move

Approved plan: Early beta access, two SIXM emails and two Discord choices (2026-12-29).

- [x] Early beta access wording everywhere, separate Connect Discord and Join Discord, snail verification email and one-time welcome email (247 app tests, 10 welcome email database checks, six simulated account states on desktop and mobile)
- [ ] After publishing: owner signs up once with a real address and checks that both emails arrive

- [x] Admin: live visits and activity log at /admin/activity (255 app tests, 12 database checks)
- [ ] After publishing: owner opens "Live and activity (Admin)" with an admin account and sees real visits and countries
- [x] Admin: Discord status, filters, search and export in the account list (256 app tests, 8 database checks)
