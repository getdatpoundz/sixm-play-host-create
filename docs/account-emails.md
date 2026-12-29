# Account confirmation emails

The managed signup email verifies an address. The separate welcome message records the confirmed account and shows the current beta status. It never grants access, claims a ticket, includes a login token or signs anyone up for news.

## Activation

1. Publish the reviewed site with managed transactional sending enabled for `joinsixm.com`. It uses the existing Lovable email and Supabase server credentials. Local and preview hosts cannot send through these handlers.
2. Configure a dedicated `SIXM_CONFIRMATION_SECRET` in server secrets and the trusted event sender. A newly confirmed web session already triggers the receipt for 15 minutes. **The following backend connection is needed for confirmations without a browser return and durable retries.**
3. In the managed backend, enqueue an event after the first committed transition of `auth.users.email_confirmed_at` from null to a timestamp, or an insert with a confirmed email. Exclude later sign-ins, address changes, password resets and metadata updates. Do not replay historical accounts or forward the full user row.
4. Send an HTTPS POST to `https://joinsixm.com/api/internal/account-confirmed` with `Authorization: Bearer <secret>` and JSON containing only `user_id` (UUID) and `email_confirmed_at` (ISO timestamp with timezone, retaining milliseconds). Keep credentials and payloads out of logs.

The receiver rechecks the account, confirmed address and event time. The web session and event share one provider key per account. The server stores `sixm_welcome.acceptedAt` in Auth app metadata after acceptance. A queued receipt can still bounce. Check the provider's delivery log for the final outcome.

| Response | Sender action |
| --- | --- |
| 204 | Stop. The provider accepted the receipt or the event no longer applies. |
| 503 or timeout | Retry the same event with backoff, respecting `Retry-After`. Alert after the retry limit. |
| 400, 401, 404, 405 | Check the event format, sender credentials and production destination. |
| 422 | Inspect the provider rejection. Respect suppression and bounce handling. |

## Optional email

News and events start off. The signed-in account holder can opt in or unsubscribe under their profile. Any future campaign must check `newsPreference(userId)` at send time, skip on errors, and retain provider unsubscribe controls. Consent is specific to the confirmed address. Never use the essential account receipt for a campaign.

## Release check

Use an approved test inbox. Verify one new signup with the browser open and another with the browser closed after confirmation. Replay the same event and verify a single accepted receipt per account. Check the status link and Discord invitation on desktop and mobile. Toggle news on and off, confirm the preference persists after reload, and verify password recovery still works.
