# SIXM ecosystem expansion

## Goal

Extend the existing joinsixm.com platform through four phases, using one SIXM account and Lovable Cloud. Preserve the homepage, supplied imagery, logo, fonts, existing URLs/SEO, account profiles, Discord, beta invitations/approvals, private signed releases, launcher services and marketplace moderation.

No duplicate authentication or marketplace, destructive migrations, production data resets, real account/Discord test actions, publication or live payment activation. Features requiring the separate launcher/server runtime remain explicitly unavailable until connected and verified.

## Confirmed starting point

Code inspection confirmed TanStack Start, the single root AuthProvider, shared navigation/style tokens and existing account, marketplace, tester and admin server-function boundaries. Existing routes include /account, /tester, /server-hosting, /docs, /admin and marketplace listing, publishing, editing, review and dashboard pages.

The read-only database catalogue contains existing account, creator, script/version/download/report, Discord, invite, tester and private launcher-service tables; it does not contain the proposed server registry, membership, webshop or payment tables. Package/source inspection found no Stripe implementation. Current documentation marks hosting commands and scripting APIs as unconfirmed and names Lua 5.4 rather than the brief's Luau formats.

Verify current grants, storage policies and runtime behaviour before implementation; structural inspection is not a live integration test.

## Decisions and dependencies

- Obtain the actual launcher deep-link/agent protocol, runtime capacity, artifact downloads, manifest format and scripting SDK. Resolve Lua versus Luau before conversion or generation. Do not invent commands, natives or operating-system support.
- Confirm the SIXM business country/currencies. Verify the available Stripe integration supports Connect onboarding, the chosen charge model and application fees; subscription Checkout alone does not establish seller-payment support. Complete required configuration before payment code.
- Before enforcing limits, define Network license count/slot bounds, Starter eligibility, failed-payment grace rules, plan-change timing, AI quotas and seller/refund policies. Keep unknown features disabled rather than guess.
- Require genuine hosting agreements/URLs and official resource packages. Public creator information needs an explicit public-facing workflow, not broad private-profile access.

## Layout and navigation

Keep existing SIXM fonts, logo and two neutral graphite surfaces with off-white text and lime emphasis. No homepage redesign, blue accents, extra translucent grey shades or invented statistics. Dashboard screens are compact and productive, with a persistent sidebar, account picture/name, dense tables and a mobile drawer.

Public navigation gains Servers and Host a Server, retaining Marketplace, Documentation, Community and current download availability. Signed-in account menu gains Dashboard, My Servers, My Purchases, Creator Dashboard, Billing, Account Settings and Sign Out; platform Admin stays authorization-gated.

/dashboard shows only relevant genuine servers, library/purchases, memberships, earnings, activity and staff invitations. Empty accounts receive useful actions; unavailable measurements are labelled, not fabricated. All user-facing content remains English.

## Phase 1 — Dashboard, setup, memberships and licenses

1. Create /dashboard and its shared account navigation. Reuse existing profile, library and creator workflows; introduce purchases/earnings only when backed by Phase 3.
2. Extend /server-hosting and add /servers/create: plan selection, server details, eligible payment, license issuance and deployment guidance. Paid plans cannot activate before verified Phase 3 payment support.
3. Store administrator-configurable defaults: Starter $0/month, one license, local/private servers and up to 16 slot entitlement; Creator $19/month and up to 64; Network $49/month and 128+ entitlement subject to confirmed bounds. Display supported runtime capacity separately. Unfinished tools are not marketed as available paid benefits.
4. Add unique server identity/slug, owner, description, mode, region, language, capacity, visibility, optional supplied logo/banner and Discord URL. Validate ownership, concurrent slug conflicts and plan limits server-side.
5. Securely issue sixm_live_ licenses, storing only verifiers. Show a complete key once on issuance/rotation, mask thereafter; rotation/revocation invalidates old credentials/sessions. Configuration examples require the actual runtime contract.
6. Add /dashboard/servers plus server settings/license pages. Extend /admin with plan, license, partner and server moderation controls while preserving all existing tools and global roles.
7. Build the registry and real hosting-partner configuration. Public eligibility requires membership, active license, allowed listing status and fresh authenticated heartbeat. Show only genuine artifact downloads and external hosting links; provisioning requires a connected provider API.

Acceptance: shared accounts preserved; cross-owner access denied; paid selection grants nothing; licenses never exposed after issuance; unverified servers cannot appear publicly.

## Phase 2 — Agent, management, staff and discovery

1. Implement a documented versioned server-scoped API for registration, license validation, short-lived sessions, heartbeat/status, logs, commands, acknowledgements and reconnects. Integrate the separate agent against the supplied contract; website code does not itself run a game server.
2. Build /dashboard/servers/:id with independent Overview, Console, Players, Files, Resources, Staff, Settings, License/Billing and Activity URLs. Preserve selected server. Disconnected screens say Waiting for server connection; commands succeed only after agent acknowledgement.
3. Console: bounded timestamped log stream, event severity, search/filter, pause, visible clear, download, history and documented autocomplete. Enforce granular command permissions; no OS shell. Bound queue size, retention and command expiry.
4. Files/resources: directory-confined operations, validated ZIP uploads, editor, dirty-state protection, versions/backups and acknowledged start/stop/restart. Load Monaco only for editing actual supported formats; reject traversal, oversized extraction and unsafe paths.
5. Server-specific staff roles, granular permissions and username invitations remain separate from global platform admin. Player data/actions require genuine connected-agent reports. Prevent private account directory searches and audit sensitive actions.
6. Add /servers and /servers/:slug with supplied media, genuine player/status data, filters, categories, sorting, favorites and details. Use only the documented launcher deep-link scheme; otherwise offer actual download availability or copy a public server address.

Acceptance: owner/staff/tenant isolation, session expiry/revocation, stale-heartbeat exclusion, replay-safe acknowledgements, safe archives, offline states and permission enforcement for every action.

## Phase 3 — Test billing, webshops and paid marketplace

1. Configure Stripe in test mode after capability/setup verification. Implement recurring memberships, Customer Portal, invoices, payment methods and upgrade/downgrade/cancel/failure handling. Eligible methods depend on country, currency and billing type.
2. Verify webhook signatures and durably deduplicate events. Entitlements/orders never depend on browser redirects. Implement supported Connect onboarding and seller capability checks before sales, validating charge model and applicable provider/game monetization rules.
3. Add /dashboard/servers/:id/store and /store/:serverSlug: store settings, supplied media, terms/refunds, categories/products, discounts, one-time/eligible recurring prices, visibility, cart, recipient account-ID confirmation, checkout, order history and delivery status. Gifting requires explicit enablement.
4. Compute 15% platform commission and 85% seller share in integer minor units server-side; separately display processing fees, taxes, refunds and adjustments. Define rounding/refund allocation before charging.
5. Verified payments create unique durable delivery jobs. Send signed server-scoped requests, retry safely, queue offline recipients/servers and mark delivered only on acknowledgement. Agent-side persistent deduplication is required to avoid duplicate in-game grants.
6. Extend existing scripts, versions and creator workflows with paid settings, additional categories, supplied screenshots/video, compatibility/dependencies, favorites, verified purchase reviews, discounts and storefronts. Preserve old categories/URLs, free resources, review rules and issued-link withdrawal. Official/verified badges require admin authorization.
7. Add /dashboard/purchases and /dashboard/billing; extend the existing creator dashboard for onboarding, sales, fees, earnings, payouts and entitlements. Add opt-in /creators/:username using narrowly selected public creator data without read-all profile/avatar policies.
8. Add resource entitlements, permitted assignment/transfer to server licenses, protected downloads and installation history. Signed/encrypted runtime enforcement waits for actual runtime support; never claim unbreakable protection.
9. Extend /admin with shops, sellers, transactions, revenue/commissions, payouts, disputes/refunds, moderation and feature controls, preserving account/beta/Discord/release administration.

Acceptance: test signed/invalid/duplicate/reordered webhooks, failed payments, subscription changes, seller eligibility, refunds, correct commission arithmetic and acknowledged idempotent delivery. Free marketplace downloads remain unchanged. No live activation.

## Phase 4 — Importer, Studio, Core and analytics

1. FiveM importer: safe archive analysis, structure/dependencies, versioned documented mappings, unsupported-native report, side-by-side diff, manual edits and validation. Never decrypt escrow; deploy only after confirmation and connected-agent permission checks.
2. SIXM Studio: streamed generation progress, file explorer/editor, explanation/repair, per-file regeneration, drafts/history and explicit review/deployment. Ground output in supplied versioned SDK documentation; persisted monthly quotas are configurable and enforced server-side. Do not execute generated scripts in the cloud app.
3. SIXM Core/RP Core: publish genuine compatible packages through existing moderation. Modules/dependencies support selected install/update/rollback only when actual files and agent integration exist; no invented installable modules.
4. Analytics: received player/performance/session/revenue events, bounded retention, date filters and genuine empty states. Network tooling aggregates only authorized servers.
5. Genuine hosting-partner click tracking and optional promotion controls; never imply provisioning or conversion attribution without provider support.

Acceptance: unsupported conversions fail safely, generated APIs match the supplied SDK, quotas survive concurrency/reloads, missing packages cannot install, analytics use real data and network access stays scoped.

## Technical details

- Retain TanStack routes, one AuthProvider and token-based styling. New focused UI modules use pure rules, server-only logic and authenticated server functions. External APIs/webhooks use caller-verified /api/public/ handlers.
- Use Lovable Cloud additive migrations through the ordinary tool. Add columns for same-entity/same-access data; separate concepts/access scopes get related tables. Stage only tables required by each phase, preserve history and existing private policies.
- Indexed owner/staff RLS and explicit grants enforce tenant isolation. Sensitive verifiers, sessions and payment events stay server-only; public projections expose approved fields only. No secrets, full licenses or private downloads in logs.
- Persist jobs in Cloud, not process memory; bound ingestion/retention/queues and prefer events over polling. Verify a supported execution facility before promising long-lived sockets or heavy conversion work within Cloudflare Worker limits.
- Studio uses @lovable.dev/ai-gateway server-side, resolved models, generated SDK contracts and streaming. No bare external AI proxy. Public supplied media uses appropriate assets/storage; private resources remain protected.

## Verification and delivery

Each phase receives focused rule tests, synthetic rollback-only database tests and desktop/mobile browser checks. Cover signed-out access, owner/staff/admin boundaries, cross-server isolation, races, validation failures, loading/empty/error/retry states and real acknowledgements. Re-run relevant existing account/profile, Discord/beta, marketplace, signed-update, friends, pairing/reconnect, TURN and admin-ticket checks.

Require clean build/typecheck and relevant tests before reporting completion. Track open work by external dependency. Final delivery lists routes, applied migrations, integrations actually exercised, configuration needed, required launcher/agent changes and features awaiting runtime integration. The owner publishes; live payments require separate explicit approval.
