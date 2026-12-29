import { EmailAPIError, sendLovableEmail } from "@lovable.dev/email-js";
import { render, toPlainText } from "@react-email/render";
import { createElement } from "react";

import { recentlyConfirmed } from "./account";
import { confirmedAccount, mailDomain, mailOptions, saveMailState } from "./account-mail.server";
import { WelcomeEmail } from "./email-templates/welcome";
import type { Caller } from "./marketplace.server";
import { welcomeStatus } from "./tester.server";

type Trigger = { session: Caller["supabase"] } | { confirmedAt: string };
type Outcome = "skipped" | "accepted" | "rejected" | { retryAfter: number };

// The signed-in page can only catch a recent confirmation. An authenticated
// server event can retry later, but must still match the original confirmation.
export async function welcomeAccount(userId: string, trigger: Trigger): Promise<Outcome> {
  const account = await confirmedAccount(userId);
  if (!account || account.metadata["sixm_welcome"]) return "skipped";
  if ("confirmedAt" in trigger) {
    if (Date.parse(account.confirmedAt) !== Date.parse(trigger.confirmedAt)) return "skipped";
  } else if (!recentlyConfirmed(account.confirmedAt)) {
    return "skipped";
  }

  const status = await welcomeStatus(userId, "session" in trigger ? trigger.session : undefined);
  const html = await render(createElement(WelcomeEmail, { status }));
  const options = mailOptions();
  const message = {
    to: account.email,
    from: { name: "SIXM", address: "noreply@" + mailDomain },
    sender_domain: mailDomain,
    subject: "Welcome to SIXM — your account is confirmed",
    html,
    text: toPlainText(html),
    purpose: "transactional",
    // A one-time account receipt only. Never include promotions in this email.
    essential: true,
    label: "account-confirmed",
    idempotency_key: "sixm-welcome-" + userId,
  };

  // Concurrent tabs, a lost response and a failed metadata write all reuse
  // the same provider key. Acceptance into the queue is not proof of delivery.
  for (let attempt = 0; ; attempt++) {
    try {
      const result = await sendLovableEmail(message, options);
      if (
        !result.success ||
        /^(failed|rejected|suppressed|bounced|blocked)$/.test(result.status ?? "")
      ) {
        return "rejected";
      }
      break;
    } catch (error) {
      if (error instanceof EmailAPIError && !error.retryable) return "rejected";
      const wait = error instanceof EmailAPIError ? error.retryAfterSeconds : null;
      if (attempt >= 2 || (wait && wait > 1)) return { retryAfter: wait || 30 };
      await new Promise((resolve) => setTimeout(resolve, wait ? wait * 1000 : 250 * 2 ** attempt));
    }
  }
  await saveMailState(userId, { sixm_welcome: { acceptedAt: new Date().toISOString() } });
  return "accepted";
}
