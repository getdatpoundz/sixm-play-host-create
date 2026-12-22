import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import * as tester from "./tester.server";

// Each handler acts for the signed-in account from the verified session; nothing is taken from the client.
export const getTesterState = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(({ context }) => tester.getState(context));

export const requestTesterAccess = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(({ context }) => tester.requestAccess(context));

export const getTesterDownload = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(({ context }) => tester.getDownload(context));
