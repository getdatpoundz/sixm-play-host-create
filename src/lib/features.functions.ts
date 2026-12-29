import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { FEATURE_IDS } from "./features";
import * as features from "./features.server";

/** Which features are open to everyone. Holds nothing private. */
export const getFeatureAccess = createServerFn({ method: "GET" }).handler(() => features.loadFeatureAccess());

export const setFeatureAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ feature: z.enum(FEATURE_IDS), isPublic: z.boolean() }).parse(data))
  .handler(({ data, context }) => {
    const email: unknown = context.claims["email"];
    return features.setFeatureAccess({ userId: context.userId, email: typeof email === "string" ? email : "" }, data);
  });
