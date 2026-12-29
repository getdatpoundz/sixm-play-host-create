import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { PARTNER_STATUS_IDS } from "./partners";
import * as partners from "./partners.server";

const text = z.string().max(5000);

// Public on purpose: no account is needed to get in touch. Nothing stored is ever returned here.
export const submitPartner = createServerFn({ method: "POST" })
  .inputValidator((data) =>
    z.object({ values: z.object({ name: text, email: text, kind: text, community: text, link: text, message: text }), trap: text }).parse(data),
  )
  .handler(({ data }) => partners.submitPartner(data.values, data.trap));

// Both check the admin role again on the server.
export const listPartners = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ page: z.number() }).parse(data))
  .handler(({ data, context }) => partners.listPartners(context, data));

export const setPartnerStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id: z.string().uuid(), status: z.enum(PARTNER_STATUS_IDS) }).parse(data))
  .handler(({ data, context }) => partners.setPartnerStatus(context, data));
