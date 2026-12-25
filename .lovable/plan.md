# SIXM ecosystem expansion

## Goal

Extend the existing joinsixm.com platform in four phases on one SIXM account and Lovable Cloud, bounded by the SIXM 0.20.65 integration reference (25 December 2026). Preserve the homepage, supplied imagery, logo, fonts, URLs/SEO, profiles, Discord, beta invitations/approvals, private signed releases, launcher services and marketplace moderation.

No duplicate authentication or marketplace, destructive migrations, data resets, real account/Discord test actions, publication or live payments. Anything the 0.20.65 runtime does not implement is built cloud-side only and shown as Planned, Preview or Unavailable with a reason.

## What the runtime reference settles

- Capacity today: SIXM RP 2–32 seats, Free Roam 2–32 per world in 1–3 independent rooms, Private Duo 2, optional Squad 4. The 1–128 standalone test host is never applied to GTA VI. Rooms are never summed.
- Slot numbers 16/64/128+ are membership entitlements. A listing shows the lowest of plan limit, runtime limit and configured seats; 64 and 128+ carry a Planned label.
- Game hosts reject browser requests. The website never calls game routes or handles seat credentials; server data reaches the cloud only through a new outbound server agent.
- That agent, license checks in the runtime, remote process control, live logs/files, a web join link, a third-party resource loader/manifest, hot restart and paid-resource enforcement do not exist yet. They are new launcher/server work outside this project.
- Language question resolved: built-in Luau scripts are pinned client components; the test host loads registered JavaScript modules; there is no public RP scripting schema. Documentation is corrected to say exactly this.
- Purchases, staff permissions and bans key on the permanent SIXM account ID, never display name or roster ID.
- The tester update channel keeps its 40 MiB limit; the larger standalone archive stays out.

## Still open

- Business country/currencies (asked). Until answered, Phase 3 stays in design and nothing payment-related is enabled.
- Confirm the available Stripe integration supports seller onboarding and application fees before any payment code.
- Network license count, failed-payment grace, plan-change timing, AI quotas, refund/seller policies. Unknowns stay disabled.
- Genuine hosting-partner agreements and official resource packages.

## Layout and navigation

Existing fonts, logo, two graphite surfaces, off-white text, lime emphasis. No homepage redesign, blue or invented statistics. Dashboard screens are compact: persistent sidebar, account picture/name, dense tables, mobile drawer. English throughout.

Public navigation gains Servers and Host a Server. The account menu gains Dashboard, My Servers, My Purchases, Creator Dashboard, Billing, Account Settings, Sign Out; Admin stays gated. One shared status badge set (Live, In testing, Preview, Planned, Unavailable) with a short reason line is used everywhere.

## Phase 1 — Dashboard, setup, memberships, licenses

1. /dashboard with shared account navigation and genuine empty states.
2. Extend /server-hosting and add /servers/create: plan, server details, license, deployment guidance taken from the reference (Node.js 24+, launcher Host Server, single port default 30121, optional UPnP, Direct Connect with fingerprint confirmation).
3. Admin-configurable plans: Starter $0 (one license, local/private, up to 16); Creator $19 (64, Planned above 32); Network $49 (128+, Planned). Paid plans cannot be bought until Phase 3.
4. Server record: slug, owner, description, mode (RP, Free Roam, Duo, Squad), region, language, configured seats validated against the mode's real bounds, visibility, supplied logo/banner, Discord URL.
5. Issue sixm_live_ licenses, storing verifiers only, shown once. Labelled as a cloud credential for the future agent; the page states the current runtime does not check it.
6. /dashboard/servers with settings and license pages.
7. Correct Documentation to the reference: capacity, hosting steps, scripting status, no join link.

Acceptance: existing accounts untouched; cross-owner access denied; choosing a paid plan grants nothing; licenses unreadable after issuance; seats outside real bounds rejected; no server public without a verified heartbeat.

## Phase 2 — Agent API, management, staff, discovery

1. Versioned, server-scoped cloud API under /api/public/: registration with license, short-lived sessions, heartbeat, version and capability report, command queue with acknowledgements, verified player-to-account mapping. Published as a specification for the launcher/server team and exercised here with a synthetic agent only.
2. /dashboard/servers/:id with Overview, Players, Resources, Staff, Settings, License/Billing, Activity, Console and Files. Each control is enabled only by a capability the connected agent reports; Console, Files and start/stop/restart ship disabled with the reason "needs server agent support".
3. Heartbeat fields mirror the runtime: name, active players, reserved seats, capacity, tick rate, rooms listed separately.
4. Server staff roles with granular permissions and username invitations, stored against account IDs, separate from platform admin.
5. /servers and /servers/:slug: only servers with a current verified heartbeat; players shown as active plus reserved against effective capacity; filters, favourites; actions are Copy address and Download SIXM (following current download availability). No join button.

Acceptance: tenant isolation, session expiry/revocation, stale-heartbeat exclusion, replay-safe acknowledgements, capability gating, permission checks on every action, honest offline states.

## Phase 3 — Test billing, webshops, paid marketplace

1. After country and Stripe capability are confirmed: test mode only, signed and deduplicated webhooks.
2. Memberships: subscribe, change, cancel, failed payment handling; entitlement changes never raise runtime capacity.
3. Server webshop: /dashboard/servers/:id/store and /store/:serverSlug with products, cart, recipient account-ID confirmation, checkout, order history.
4. Delivery states: Paid, Pending delivery, Delivered. Delivered appears only after a verified payment, an idempotent fulfilment job and a server acknowledgement; orders stay pending while the server is offline or lacks delivery capability, and the shop says so before purchase.
5. 15% commission / 85% seller share in integer minor units, server-side; fees, taxes, refunds shown separately.
6. Extend existing scripts/versions with paid settings, categories, compatibility target and a "runtime compatibility not verified" label; protected downloads and entitlements. Free downloads unchanged. In-game license enforcement shown as Unavailable.
7. /dashboard/purchases, /dashboard/billing, creator earnings; /admin gains shops, sellers, transactions, commissions, refunds and feature switches.

Acceptance: invalid/duplicate/reordered webhooks, failed payments, plan changes, refunds, exact commission arithmetic, idempotent acknowledged delivery, offline-pending orders. No live activation.

## Phase 4 — Importer, Studio, Core, analytics

1. FiveM importer as an analysis report: safe ZIP inspection of server.cfg, fxmanifest.lua and __resource.lua, structure and dependencies, escrowed files flagged and never opened. No translation, execution or deployment; the page says conversion is planned.
2. SIXM Studio as Preview: drafts grounded only in documented surfaces (replication SDK, test-host resource configuration), file explorer/editor, quotas, explicit review; no deploy action, drafts labelled untested against the RP runtime.
3. SIXM Core/RP Core listings only when genuine packages exist; Luau, MLO and vehicle deployment stay Preview until a loader and versioned manifest exist.
4. Analytics from received agent events only, bounded retention, genuine empty states.
5. Hosting-partner links and click tracking only for real partners.

Acceptance: unsupported input fails safely, nothing references undocumented APIs, quotas survive concurrency, no install path for missing packages, analytics show real data only.

## Technical details

- Keep TanStack routes, the single AuthProvider and token styling. New modules follow the existing pattern: pure rules, server-only logic, authenticated server functions; outside callers use caller-verified /api/public/ handlers.
- Additive migrations only, staged per phase. Owner/staff RLS with explicit grants; license verifiers, agent sessions and payment events have no client grants; public views expose approved fields only. No secrets, licenses or downloads in logs.
- Unchanged: profiles projection display_name,avatar_path, sixm_friends, sixm_pair, sixm_reconnect, sixm_windows_update, sixm_admin_issue/redeem, /api/public/sixm-turn, tester bucket limit. Their self-tests are re-run each phase.
- Agent API uses request/response with polling-friendly heartbeats and a durable command queue in Cloud; no long-lived sockets are promised.
- Effective capacity is one shared function: min(plan limit, mode limit, configured seats).
- Studio uses the Lovable AI Gateway server-side with streaming.

## Verification and delivery

Each phase: focused rule tests, synthetic rollback-only database tests, desktop/mobile browser checks covering signed-out, owner, staff and admin boundaries, cross-server isolation and loading/empty/error states, plus build and typecheck. Final report per phase lists routes, applied migrations, what was exercised, required configuration, and the launcher/server work each gated feature waits on. The owner publishes; live payments need separate approval.
