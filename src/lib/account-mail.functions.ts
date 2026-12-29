import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { PRODUCTION_ORIGIN } from "./account";
import { newsPreference } from "./account-mail.server";
import { welcomeAccount } from "./welcome.server";

function onLiveSite() {
  return new URL(getRequest().url).origin === PRODUCTION_ORIGIN;
}

export const welcomeAfterConfirmation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    if (!onLiveSite()) return null;
    try {
      const result = await welcomeAccount(context.userId, { session: context.supabase });
      if (result === "rejected") console.warn("Account welcome email rejected");
      return typeof result === "object" ? result.retryAfter : null;
    } catch {
      console.warn("Account welcome email unavailable");
      return 30;
    }
  });

async function preference(id: string, value?: boolean) {
  if (onLiveSite()) {
    try {
      return await newsPreference(id, value);
    } catch {
      // Provider errors can contain recipient details. Never return them to the client.
    }
  }
  throw new Error("Email preferences are unavailable.");
}

export const getNewsPreference = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(({ context }) => (onLiveSite() ? preference(context.userId) : null));

export const setNewsPreference = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.boolean().parse(data))
  .handler(({ context, data }) => preference(context.userId, data));
