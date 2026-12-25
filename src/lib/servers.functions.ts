import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import * as servers from "./servers.server";

// Every handler acts for the verified session account only; no owner id comes from the client.
export const getDashboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(({ context }) => servers.getDashboard(context));

export const getServer = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.strictObject({ id: z.string().uuid() }).parse(data))
  .handler(({ data, context }) => servers.getServer(context, data.id));

export const createServer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.record(z.string(), z.unknown()).parse(data))
  .handler(({ data, context }) => servers.createServer(context, data));

export const updateServer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.strictObject({ id: z.string().uuid(), details: z.record(z.string(), z.unknown()) }).parse(data))
  .handler(({ data, context }) => servers.updateServer(context, data));

export const rotateLicense = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.strictObject({ id: z.string().uuid() }).parse(data))
  .handler(({ data, context }) => servers.rotateLicense(context, data.id));

export const savePlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.record(z.string(), z.unknown()).parse(data))
  .handler(({ data, context }) => servers.savePlan(context, data));
