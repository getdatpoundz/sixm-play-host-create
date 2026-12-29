import { createHash, timingSafeEqual } from "node:crypto";
import { z } from "zod";

import { PRODUCTION_ORIGIN } from "./account";
import { welcomeAccount } from "./welcome.server";

// Only the first transition to a confirmed address. Never accept a raw auth.users row.
const confirmationEvent = z.strictObject({
  user_id: z.uuid(),
  email_confirmed_at: z.iso.datetime({ offset: true }),
});

const hash = (value: string) => createHash("sha256").update(value, "utf8").digest();

/** Internal delivery path when the confirmation link never returns to the website. */
export async function handleConfirmationEvent(request: Request) {
  const secret = process.env["SIXM_CONFIRMATION_SECRET"];
  if (!secret || new URL(request.url).origin !== PRODUCTION_ORIGIN)
    return new Response(null, { status: 404 });
  if (request.method !== "POST") return new Response(null, { status: 405 });
  if (
    !timingSafeEqual(hash(request.headers.get("authorization") ?? ""), hash("Bearer " + secret))
  ) {
    return new Response(null, { status: 401 });
  }

  const event = confirmationEvent.safeParse(await request.json().catch(() => null));
  if (!event.success) return new Response(null, { status: 400 });
  try {
    const result = await welcomeAccount(event.data.user_id, {
      confirmedAt: event.data.email_confirmed_at,
    });
    if (typeof result === "object") {
      return new Response(null, {
        status: 503,
        headers: { "Retry-After": String(result.retryAfter) },
      });
    }
    if (result === "rejected") return new Response(null, { status: 422 });
    return new Response(null, { status: 204 });
  } catch {
    return new Response(null, { status: 503, headers: { "Retry-After": "30" } });
  }
}
