import { getRequest } from "@tanstack/react-start/server";

import { supabaseAdmin } from "@/integrations/supabase/client.server";

import { sendTemplateEmail } from "./email-templates/send-email";

/** Previews share the live accounts, so only the published site may send. */
const PUBLISHED = ["https://joinsixm.com", "https://www.joinsixm.com", "https://sixm-play-host-create.lovable.app"];
/** The page waits at most this long. The reservation runs out later, so an unanswered send is tried again. */
const WAIT_MS = 5000;

/**
 * Sends the one welcome email of a newly confirmed account. The database reserves it first, so two open pages
 * or a later visit never send another. A failure is logged without the address and never stops the page.
 */
export async function sendWelcomeEmail(userId: string): Promise<void> {
  try {
    if (!PUBLISHED.includes(new URL(getRequest().url).origin)) return;
    const claim: { data: string | null; error: unknown } = await supabaseAdmin.rpc("welcome_email_claim", { _user: userId });
    if (claim.error || !claim.data) return;
    const send = async (address: string) => {
      // A blocked recipient also counts as finished; the fixed key keeps a repeated send from arriving twice.
      await sendTemplateEmail("welcome", address, { idempotencyKey: `welcome-${userId}` });
      await supabaseAdmin.rpc("welcome_email_done", { _user: userId });
    };
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error("timeout")), WAIT_MS); });
    await Promise.race([send(claim.data), timeout]).finally(() => clearTimeout(timer));
  } catch (error) {
    const code = error && typeof error === "object" && "code" in error ? String(error.code) : "unanswered";
    console.error("welcome email not sent", code);
  }
}
