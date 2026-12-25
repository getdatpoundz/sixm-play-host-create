# SIXM multiplayer ecosystem expansion

## Goal and boundaries

Extend joinsixm.com into one platform for players, server owners, staff and creators, using the existing SIXM account and Lovable Cloud. Deliver the four phases in dependency order, with working cloud functionality and explicit unavailable states wherever the separate launcher, server runtime, payments or genuine resource files are not connected.

Preserve the homepage composition, supplied imagery, logo, typography, existing URLs, SEO, accounts, usernames, avatars, Discord consent, beta eligibility and approvals, private signed Windows releases, friends, pairing, TURN and in-game admin tickets. No duplicate marketplace or authentication, destructive migrations, changes to existing player data, production publication or live payment activation.

## Confirmed starting point

The inspected code uses TanStack Start, a single root AuthProvider, shared navigation and stylesheet tokens, and server-function boundaries for account, marketplace, tester and admin operations. The existing marketplace has approved public listings, creator submissions, version review, a downloaded library and reports. Existing routes include /account, /tester, /server-hosting, /docs, /admin and the marketplace routes.

A read-only database catalogue inspection found the existing public account, creator, script, moderation, Discord, invite and tester tables, plus private launcher-service tables. It did not find the proposed server registry, membership, webshop or payment tables. The inspected package list and source search did not show Stripe integration code. Current hosting and scripting documentation marks hosting commands and public scripting API signatures as unconfirmed; it describes Lua 5.4 rather than the requested Luau formats.

These checks establish structure, not a successful live integration or permission audit. Verify existing grants, policies, storage rules and affected behaviours before implementation.

## Dependencies to resolve

- Obtain the actual launcher/server-agent protocol, deep-link format, supported runtime versions and slot capacity, resource manifest format, scripting APIs and genuine server artifacts. Reconcile Lua versus Luau before generating or converting code. Do not invent native mappings, configuration directives or working server downloads.
- Confirm the SIXM business country and supported currencies. Validate the available Stripe integration specifically supports Connect onboarding, the chosen charge model and application fees; ordinary subscription Checkout alone does not establish marketplace support. Confirm required payment setup before enabling anything.
- Define Network license count and slot bounds, Starter eligibility, plan changes, failed-payment grace rules, AI quotas and seller/refund policies before enforcing those limits. Keep unknown values configurable and unadvertised rather than guessing.
- Obtain genuine hosting agreements/URLs, official resource packages and public creator opt-in information. Missing integrations remain disabled with clear setup guidance.

## Design and navigation

Retain the existing SIXM fonts and supplied logo. Keep two neutral graphite surface tones, off-white text, lime emphasis and restrained motion; do not add blue or more translucent surface shades. Treat the brief's colour examples as direction, not permission to restyle the existing homepage.

Public navigation gains Servers and Host a Server while keeping Marketplace, Documentation, Community and the existing download availability. Signed-in members gain an account dropdown for Dashboard, My Servers, My Purchases, Creator Dashboard, Billing, Account Settings and Sign Out. Only authorized platform admins receive the admin link.

/dashboard uses a compact persistent sidebar, account picture/name, clear page headings, dense tables and mobile drawer navigation. Overview displays only relevant real data: servers, purchases/downloads, memberships, creator earnings, activity and staff invitations. Unavailable metrics say so; empty accounts get useful actions, never fabricated cards.

## Phase 1 — Account dashboard, server setup and licensing

1. Add the shared dashboard shell and account menu without replacing existing profile editing or marketplace management. Connect existing library and creator data; reserve paid-purchase/earnings sections until Phase 3.
2. Extend /server-hosting and add /servers/create: select a plan, enter server details, complete payment where available, issue a license, then choose self-hosted or genuine hosting-partner guidance.
3. Store administrator-configurable plan defaults: Starter $0/month, one license and up to 16 slot entitlement; Creator $19/month and up to 64; Network $49/month and 128+ entitlement subject to separately confirmed bounds. Display runtime-supported capacity separately. Never activate paid entitlements from a selected plan or browser redirect; paid activation waits for Phase 3 verified payments.
4. Create server identity, unique slug, ownership, visibility, region, language, mode, configured capacity, optional public media and Discord URL. Handle concurrent slug conflicts and plan limits server-side.
5. Issue cryptographically random sixm_live_ licenses, store only a secure verifier, show the full key once, then mask it. Rotation revokes the old key and sessions; revocation disables validation. Provide configuration only against the confirmed runtime contract.
6. Add /dashboard/servers, server settings/license pages, and admin plan/license/server moderation controls. Preserve existing admin tools and global role assignments.
7. Build the registry and hosting-partner configuration. No public listing until membership, license, moderation/visibility and fresh authenticated heartbeat requirements are met. Do not expose unfinished feature entitlements as available.

Acceptance: shared accounts remain intact; unauthorized users cannot create/read another owner's private server or rotate its license; paid selection grants nothing; licenses are shown only on issue/rotation; registry excludes unverified servers.

## Phase 2 — Server agent, management and discovery

1. Document and implement a versioned server-scoped API for registration, license validation, short-lived sessions, heartbeat, status, logs, commands, acknowledgements and reconnects. Build the external agent adapter against the owner's actual contract; website code alone cannot install or control that agent.
2. Add /dashboard/servers/:id with independently navigable Overview, Console, Players, Files, Resources, Staff, Settings, License/Billing and Activity tabs. Preserve server context. Show Waiting for server connection when disconnected; command success requires an acknowledgement.
3. Console supports bounded timestamped log history, live updates, filter/search, pause, visible clear, download and command history. Only allow documented commands with granular permission checks; no OS shell. Restrict queues by size, retention and command expiry.
4. Files/resources support directory-confined operations, safe ZIP validation, versions/backups and confirmed start/stop/restart acknowledgements. Load Monaco only for editor use, with actual supported language formats, dirty-state protection and explicit deployment. Never read arbitrary host paths.
5. Introduce server-specific staff roles/permissions and username invitations without global admin grants or a searchable private account directory. Enforce sender/recipient actions and audit sensitive changes. Player information/actions require connected-agent data and explicit permission.
6. Add /servers and /servers/:slug with search, categories, filters, sorting, favorites, real player counts, server details and optional supplied media. Deep links use the documented launcher scheme only; otherwise show genuine download availability or a copyable public address.

Acceptance: tenant and staff isolation, expired/revoked sessions rejected, stale heartbeat removes discovery eligibility, duplicate/out-of-order acknowledgements handled, offline commands never fake success, archive traversal/zip bombs rejected and permissions enforced on every action.

## Phase 3 — Test billing, shops and paid marketplace

1. After confirming payment support and configuration, implement Stripe test subscriptions, Customer Portal, invoice/payment history and upgrade/downgrade/cancellation/failed-payment handling. Payment methods appear only where actually eligible. Verify webhook signatures and durably deduplicate events; maintain test/live separation.
2. Add supported Stripe Connect seller onboarding and account capability status before enabling sales. Validate the charge model, supported countries, currencies and game monetization/provider policies. No live activation without a separate explicit authorization.
3. Add /dashboard/servers/:id/store and /store/:serverSlug: categories/products, prices, optional recurring products, discounts, visibility, terms, cart, checkout, recipient confirmation by permanent account ID, orders and delivery status. Purchasing for another player must be explicitly enabled.
4. Calculate 15% platform commission and 85% seller share on the server in integer minor units, with processing fees, taxes, refunds and adjustments displayed separately. Define rounding, refund allocation and recurring-fee behaviour before charging.
5. After verified payment, create unique durable delivery jobs; send signed server-scoped requests, retry safely and mark delivered only on acknowledgement. Require the agent to deduplicate persistent order/delivery IDs; an offline player/server remains queued. Refunds and revocation follow the configured entitlement policy.
6. Extend existing scripts/versions/creator workflows for paid resources, categories, supplied media, compatibility/dependencies, favorites, verified purchase reviews, discounts and storefronts. Retain existing categories/URLs, free resources, version review and link-withdrawal behaviour. Add official/verified badges only through authorized admin actions.
7. Add /dashboard/purchases and /dashboard/billing; extend the existing creator dashboard with seller onboarding, sales, fees, earnings, payouts and license information. Add opt-in /creators/:username using narrowly selected public creator fields, not read-all access to profiles or private avatars.
8. Add resource purchase entitlements, permitted server-license assignment/transfer, protected downloads and installation history. Signed packages and runtime enforcement require actual runtime support; do not claim unbreakable protection.
9. Extend /admin with transactions, commissions, shops, sellers, refunds/disputes, moderation and feature controls, preserving account, beta, Discord and release management.

Acceptance: test payment/webhook fixtures cover signature rejection, duplicate/reordered events, failed payments, subscription changes, seller eligibility, refunds, correct commission arithmetic and exactly-once acknowledged delivery. Existing free marketplace download behaviour remains unchanged.

## Phase 4 — Importer, Studio, official resources and analytics

1. Build FiveM archive analysis, structure/dependency reports, supported conversion mappings, side-by-side diff, manual edits and validation. Unsupported natives stay explicitly unsupported; no escrow decryption. Deployment requires confirmation and a connected authorized agent.
2. Add SIXM Studio inside the dashboard: streamed generation progress, file explorer/editor, explanation/repair, per-file regeneration, drafts/version history and explicit review/deployment. Ground output in versioned actual SIXM SDK documentation. Enforce configurable persisted monthly quotas server-side; do not execute generated code in the cloud app.
3. Publish genuine SIXM Core modules and RP Core bundles through the existing marketplace moderation flow. Install/update/rollback only supplied compatible packages, with verified dependencies and explicit selection. No invented installable inventory/banking/voice modules.
4. Add server performance/player/retention/revenue analytics from received agent and payment events, with bounded retention and real empty states. Network tooling aggregates only servers the member is authorized to access.
5. Add genuine hosting-partner tracking and optional promotion controls; never imply one-click provisioning or conversion attribution without a connected provider capability.

Acceptance: unsupported conversion fails safely, generated APIs are validated against the supplied SDK, quotas survive reloads/concurrency, missing packages cannot install, analytics never fabricate data and network access stays scoped.

## Technical details

- Keep TanStack routes, existing AuthProvider and token-based design. New dashboard UI lives in focused modules; pure rules, server-only logic and authenticated server functions remain separated using the existing pattern. External APIs/webhooks use verified server handlers under /api/public/.
- Use Lovable Cloud and additive migrations via the ordinary migration tool. Add nullable/defaulted columns to existing entities where the new data has the same access rules; separate concepts and access scopes get related tables. Never rewrite existing migration history or broaden private profile/avatar policies.
- Stage schema by phase: plans/servers/licenses/memberships/partners; agent sessions/heartbeats/staff/invitations/commands/logs/resources/favorites; sellers/shops/products/orders/payment events/deliveries/purchases/entitlements; import/generation jobs and analytics. Avoid creating every speculative table up front.
- Enable RLS with owner/staff-scoped policies, explicit grants, indexed foreign keys and user/server equality filters. Keep sensitive verifiers, payment events and credentials server-only. Public discovery/creator views expose only approved public fields. Preserve case-insensitive account-name lookup and existing format constraints.
- Use short-lived server credentials, hashed license verifiers, redacted logs, bounded ingestion/retention and replay-safe identifiers. No tokens, full licenses or private downloads in logs. Prefer actions/heartbeats/events over frequent polling or scheduled scans.
- Long-lived agent sockets and compute-heavy archive/conversion work require a verified supported execution facility before promising them; TanStack server handlers must fit the Cloudflare Worker runtime. Persist job state in Cloud tables; do not rely on process memory.
- SIXM Studio uses @lovable.dev/ai-gateway server-side with the resolved default model, SDK-generated contracts and streamed results. No bare external AI proxy. Public media stays in approved asset/storage locations; private resources remain access controlled.

## Verification and delivery

For each phase, add focused rule tests, synthetic rollback-only database tests and browser checks on desktop/mobile. Test unauthenticated access, owner/staff/global-admin boundaries, cross-server isolation, races, validation failures, loading/empty/error/retry states and real acknowledgement handling. Re-run existing account/profile, Discord/beta, marketplace, Windows-update, friends, pairing/reconnect, TURN and admin-ticket checks appropriate to affected boundaries. Do not perform real account changes, payments, Discord actions or release uploads as test fixtures.

Require a clean build/typecheck and relevant tests before reporting a phase complete. Track unfinished work by dependency rather than leaving ordinary implementation tasks unfinished. Final delivery lists new/updated routes, applied migrations, integrations actually exercised, configuration needed, required external launcher/agent changes and unavailable runtime-dependent features. The owner publishes; live payments require separate approval.
