import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { drawInput } from "./tester-draw";
import * as draw from "./tester-draw.server";
import * as tester from "./tester.server";

// Each handler acts for the signed-in account from the verified session; nothing is taken from the client.
export const getTesterState = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(({ context }) => tester.getState(context));

export const getTesterDownload = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(({ context }) => tester.getDownload(context));

// Shape only; the strict rules, the signature and the stored file are checked in publishRelease.
const manifestInput = z.strictObject({
  version: z.string().max(16),
  bytes: z.number(),
  sha256: z.string().max(64),
  signature: z.string().max(512),
});

export const publishTesterRelease = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => manifestInput.parse(data))
  .handler(({ data, context }) => tester.publishRelease(context, data));

// Beta draw: every handler checks the admin role again on the server; non-admins get nothing back.
export const getBetaDraw = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(({ context }) => draw.getDraw(context));

export const refreshBetaDraw = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(({ context }) => draw.refreshDraw(context));

export const runBetaDraw = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => drawInput.parse(data))
  .handler(({ data, context }) => draw.runDraw(context, data));

export const setDiscordBonus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.strictObject({ enabled: z.boolean() }).parse(data))
  .handler(({ data, context }) => draw.setDiscordBonus(context, data.enabled));

export const saveOnboarding = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z.strictObject({ step: z.union([z.literal(1), z.literal(2), z.literal(3)]), skipped: z.boolean(), done: z.boolean() }).parse(data))
  .handler(({ data, context }) => tester.saveOnboarding(context, data));
