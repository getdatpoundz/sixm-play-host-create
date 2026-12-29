import { createMiddleware } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import type { FeatureId } from "./features";
import { featureAllowed } from "./features.server";

/** Signed-in callers only, and only while the feature is open or the caller is an admin. Runs before every handler. */
export const requireFeature = (feature: FeatureId) =>
  createMiddleware({ type: "function" })
    .middleware([requireSupabaseAuth])
    .server(async ({ next, context }) => {
      if (!(await featureAllowed(context.supabase, feature))) throw new Error("This SIXM feature is not open yet.");
      return next();
    });
