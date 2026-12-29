import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import * as activity from "./activity.server";

// Both handlers check the admin role again on the server; non-admins get nothing back.
export const getLiveVisits = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(({ context }) => activity.getLiveVisits(context));

export const getActivity = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ filter: z.string().max(20), page: z.number() }).parse(data))
  .handler(({ data, context }) => activity.getActivity(context, data));
