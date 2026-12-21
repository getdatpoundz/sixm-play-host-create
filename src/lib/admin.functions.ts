import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { ADMIN_ACTIONS } from "./admin";
import * as admin from "./admin.server";

const filters = { q: z.string().max(200), filter: z.string().max(20), days: z.number() };

// Every handler checks the admin role again on the server; non-admins get nothing back.
export const getAdminOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(({ context }) => admin.getOverview(context));

export const listAccounts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ ...filters, page: z.number() }).parse(data))
  .handler(({ data, context }) => admin.listAccounts(context, data));

export const exportAccounts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object(filters).parse(data))
  .handler(({ data, context }) => admin.exportAccounts(context, data));

export const accountAction = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ userId: z.string().uuid(), action: z.enum(ADMIN_ACTIONS) }).parse(data))
  .handler(({ data, context }) => {
    const email: unknown = context.claims["email"];
    return admin.accountAction(
      { supabase: context.supabase, userId: context.userId, email: typeof email === "string" ? email : "" },
      data,
    );
  });
