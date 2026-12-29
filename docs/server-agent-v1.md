# SIXM outbound server agent — protocol 1

Cloud-side specification for the SIXM server/launcher team. The 0.20.65 game server does **not** include this agent. Implement it in the separately maintained runtime before treating server management as operational. No game HTTP, seat bearer, movement, UDP snapshots or game files go through the website.

After the owner publishes the website, the base address is `https://joinsixm.com/api/public/sixm-agent/v1`. Development tests use the running preview. All four endpoints are POST with JSON, maximum 16 KiB. Native outbound requests send no `Origin` header. Browser requests are refused. Responses are `Cache-Control: no-store`. Never log request/response bodies, licenses, agent tokens or player tickets.

## Register

`POST /register`

```json
{"license":"<the server owner's issued license>","version":"0.20.65","protocol":1,"capabilities":["status","players","announce","kick"]}
```

The license is the previously issued `sixm_live_` credential (40 lowercase hex characters after the prefix). There is no account bearer on registration. The cloud checks its SHA-256 against the stored verifier, creates one random session token and stores only its digest. Registration replaces the previous session for this server.

```json
{"ok":true,"token":"<short-lived agent token>","serverId":"<server UUID>","slug":"<registered slug>","name":"<registered name>","mode":"rp","capacity":16,"capabilities":["announce","kick","players","status"],"expiresIn":3600,"heartbeatSeconds":30}
```

The token format is `sixm_agent_` followed by 64 lowercase hex characters. Use it in `Authorization: Bearer <token>` for subsequent endpoints. It lasts one hour; register again before expiry or after a 401. Replacing the license immediately invalidates the session. Unknown capabilities are dropped. Only advertise an action that the agent can actually execute and confirm; do not report power, console, files or resource deployment as supported.

Capacity is the lowest of membership slots, mode maximum and configured seats. RP and each Free Roam world max out at 32; Duo 2 and Squad 4. Plan entitlements never raise these limits. Registration is bounded to 12 attempts per license in ten minutes.

## Heartbeat and command delivery

`POST /heartbeat` with session bearer. Send every 30 seconds; requests within five seconds of the preceding accepted heartbeat return 429.

```json
{
  "name":"Vice Nights",
  "address":"203.0.113.5:30121",
  "players":2,
  "reserved":1,
  "capacity":32,
  "tickRate":30,
  "rooms":[{"id":"freeroam","name":"Free Roam","players":2,"capacity":32}],
  "roster":[{"accountId":"<verified SIXM account UUID>","id":1,"ping":33}]
}
```

`name` max 60 characters. `address` is IPv4:port, 1024–65535, or null (never a URL). `players`, `reserved`, `capacity` each 0–32 integers. `tickRate` 1–240 or null. At most three independent rooms, each 0–32 players and seats; never sum them into a larger world. At most 32 roster entries. Roster `id` is 0–999, ping -1 (unknown) to 99999. The permanent account UUID is distinct from this roster ID and from a game seat/generation.

```json
{"ok":true,"commands":[{"id":"<command UUID>","kind":"announce","payload":{"text":"Restart at nine"}}],"playersAccepted":1,"heartbeatSeconds":30}
```

The response delivers up to ten queued commands. Supported kinds:

- `announce`: `{ "text": "<1–200 characters>" }`.
- `kick`: `{ "account_id": "<verified connected UUID>", "reason": "<up to 120 characters>" }`.

Commands expire after five minutes. Persist command IDs in the agent and execute each at most once; an unacknowledged command is redelivered after a heartbeat/reconnect. Repeated acknowledgements are safe. A website action is merely waiting/sent until the agent acknowledges it. There is no arbitrary shell command, file path or executable payload.

The dashboard is offline after 90 seconds without a report. A public listing also requires public visibility, an eligible plan, a live session and current license. No paid plan is selectable yet. The public directory exposes only listing metadata and aggregate counts, never owner/staff/player identity or session credentials.

## Acknowledge

`POST /ack` with session bearer.

```json
{"id":"<command UUID>","result":"ok","detail":""}
```

Result is `ok`, `failed` or `unsupported`; detail max 200 characters. Keep details free of credentials or private player information. The first acknowledgement is stored. A duplicate returns the first recorded result without changing it.

```json
{"ok":true,"duplicate":false,"result":"ok"}
```

A command for another server returns 404; an expired command returns 410. Re-registering does not erase pending commands.

## Verify a player's SIXM account

The signed-in launcher first calls authenticated `POST /rest/v1/rpc/sixm_server_ticket` with `{ "p_server": "<server UUID>" }`. It receives a random 64-hex ticket or null. Tickets expire after 60 seconds and are bound to the caller's permanent account and this server. No account-ID input is accepted. Pass the ticket from the launcher to that server over its separately authenticated transport; integrating this passage is runtime work, not implemented in the website.

The server then calls `POST /verify-player` with its agent bearer and `{ "ticket": "<ticket>" }`.

```json
{"ok":true,"accountId":"<verified SIXM account UUID>","displayName":"Alex"}
```

The cloud consumes the exact unexpired ticket once and rechecks the active account. Wrong server, replay, expired ticket or revoked account is refused. `displayName` may be null. Do not substitute a typed name, roster ID or a UUID supplied by a player. Heartbeat roster entries with no verified ticket mapping are ignored. Players disappear from the connected roster when omitted from the next heartbeat. Only owner/staff with `players` permission can view the verified roster.

## Error responses

`{"ok":false,"error":"<code>"}`: 400 `invalid` or `unsupported_protocol`; 401 `unauthorized`; 403 `forbidden` (browser origin, or hosting is not open for the server's owner); 404 `not_found`; 405 `method_not_allowed`; 410 `expired`; 429 `rate_limit`; 503 `unavailable`.

Retry temporary failures with backoff. Do not re-register on every heartbeat. Do not mark an action done on a network timeout or on receipt of a command: acknowledge only after the agent actually attempts it. Resolve a player target against the locally verified account mapping, never display name alone.

## Website permissions and unavailable integrations

Accepted per-server staff permissions: `players`, `announce`, `kick`, `settings`, `activity`, `staff`. The owner holds all permissions. Invitations must be accepted. Only an owner may grant staff management; a staff manager may grant only permissions they hold and cannot change another manager. These roles grant no platform admin rights.

Power controls, console, files, resources, paid licensing, billing and game delivery remain unavailable. The public page offers Copy address and the existing unavailable Download soon control; it never invents a launcher join URI.

## Verification

`supabase/tests/server_agent_selftest.sql` covers the database contract using rollback-only synthetic fixtures. `src/test/agent.test.ts` covers HTTP validation, digest handling, capability gates, capacities and status mapping. No real server or player was connected during implementation.
