import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { requireFeature } from "./feature-middleware";
import * as servers from "./servers.server";

// Both check the signed-in caller and the feature before any handler runs.
const hosting = requireFeature("server_hosting");
const browser = requireFeature("server_browser");

// Every handler acts for the verified session account only; no owner id comes from the client.
export const getDashboard = createServerFn({ method: "GET" })
  .middleware([hosting])
  .handler(({ context }) => servers.getDashboard(context));

export const getManage = createServerFn({ method: "GET" })
  .middleware([hosting])
  .inputValidator((data: unknown) => z.strictObject({ id: z.string().uuid() }).parse(data))
  .handler(({ data, context }) => servers.getManage(context, data.id));

export const setVisibility = createServerFn({ method: "POST" })
  .middleware([hosting])
  .inputValidator((data: unknown) => z.strictObject({ id: z.string().uuid(), visibility: z.enum(["private", "public"]) }).parse(data))
  .handler(({ data, context }) => servers.setVisibility(context, data));

export const queueCommand = createServerFn({ method: "POST" })
  .middleware([hosting])
  .inputValidator((data: unknown) =>
    z.strictObject({ id: z.string().uuid(), kind: z.enum(["announce", "kick"]), payload: z.record(z.string(), z.string().max(200)) }).parse(data),
  )
  .handler(({ data, context }) => servers.queueCommand(context, data));

export const staffAction = createServerFn({ method: "POST" })
  .middleware([hosting])
  .inputValidator((data: unknown) =>
    z
      .strictObject({
        id: z.string().uuid(),
        action: z.enum(["invite", "set", "remove", "accept"]),
        target: z.string().uuid().optional(),
        username: z.string().trim().max(20).optional(),
        permissions: z.array(z.string().max(20)).max(6).optional(),
      })
      .parse(data),
  )
  .handler(({ data, context }) => servers.staffAction(context, data));

export const getFavourites = createServerFn({ method: "GET" })
  .middleware([browser])
  .handler(({ context }) => servers.getFavourites(context));

export const setFavourite = createServerFn({ method: "POST" })
  .middleware([browser])
  .inputValidator((data: unknown) => z.strictObject({ serverId: z.string().uuid(), on: z.boolean() }).parse(data))
  .handler(({ data, context }) => servers.setFavourite(context, data));

export const createServer = createServerFn({ method: "POST" })
  .middleware([hosting])
  .inputValidator((data: unknown) => z.record(z.string(), z.unknown()).parse(data))
  .handler(({ data, context }) => servers.createServer(context, data));

export const updateServer = createServerFn({ method: "POST" })
  .middleware([hosting])
  .inputValidator((data: unknown) => z.strictObject({ id: z.string().uuid(), details: z.record(z.string(), z.unknown()) }).parse(data))
  .handler(({ data, context }) => servers.updateServer(context, data));

export const rotateLicense = createServerFn({ method: "POST" })
  .middleware([hosting])
  .inputValidator((data: unknown) => z.strictObject({ id: z.string().uuid() }).parse(data))
  .handler(({ data, context }) => servers.rotateLicense(context, data.id));

export const savePlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => z.record(z.string(), z.unknown()).parse(data))
  .handler(({ data, context }) => servers.savePlan(context, data));

export const getMetrics = createServerFn({ method: "GET" })
  .middleware([hosting])
  .inputValidator((data: unknown) => z.strictObject({ id: z.string().uuid() }).parse(data))
  .handler(({ data, context }) => servers.getMetrics(context, data.id));
