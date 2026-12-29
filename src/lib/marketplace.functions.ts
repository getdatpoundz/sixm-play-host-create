import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { requireFeature } from "./feature-middleware";
import { requestToken } from "./features.server";
import * as marketplace from "./marketplace.server";

const text = (max: number) => z.string().max(max);
const id = z.string().uuid();

const listingInput = {
  title: text(200),
  summary: text(400),
  description: text(10000),
  installGuide: text(10000),
  category: text(40),
};
const versionInput = {
  version: text(40),
  changelog: text(4000),
  filePath: text(120),
  fileName: text(260),
};

// Runs before every member action below.
const marketplaceAccess = requireFeature("marketplace");

// Approved scripts only. The database answers visitors only while the marketplace is open, admins always.
export const listScripts = createServerFn({ method: "GET" })
  .inputValidator((data) => z.object({ q: text(200), category: text(40), page: z.number(), official: z.boolean().optional() }).parse(data))
  .handler(({ data }) => marketplace.listScripts(data, requestToken()));

export const getScript = createServerFn({ method: "GET" })
  .inputValidator((data) => z.object({ slug: text(120) }).parse(data))
  .handler(({ data }) => marketplace.getScript(data.slug, requestToken()));

// Everything below needs a signed-in SIXM account.
export const getDashboard = createServerFn({ method: "GET" })
  .middleware([marketplaceAccess])
  .handler(({ context }) => marketplace.getDashboard(context));

export const getOwnScript = createServerFn({ method: "GET" })
  .middleware([marketplaceAccess])
  .inputValidator((data) => z.object({ id }).parse(data))
  .handler(({ data, context }) => marketplace.getOwnScript(context, data.id));

export const createScript = createServerFn({ method: "POST" })
  .middleware([marketplaceAccess])
  .inputValidator((data) => z.object({ displayName: text(80), ...listingInput, ...versionInput }).parse(data))
  .handler(({ data, context }) => marketplace.createScript(context, data));

export const updateScript = createServerFn({ method: "POST" })
  .middleware([marketplaceAccess])
  .inputValidator((data) => z.object({ id, ...listingInput }).parse(data))
  .handler(({ data, context }) => marketplace.updateScript(context, data));

export const addVersion = createServerFn({ method: "POST" })
  .middleware([marketplaceAccess])
  .inputValidator((data) => z.object({ scriptId: id, ...versionInput }).parse(data))
  .handler(({ data, context }) => marketplace.addVersion(context, data));

export const setPublished = createServerFn({ method: "POST" })
  .middleware([marketplaceAccess])
  .inputValidator((data) => z.object({ id, published: z.boolean() }).parse(data))
  .handler(({ data, context }) => marketplace.setPublished(context, data));

export const getDownload = createServerFn({ method: "POST" })
  .middleware([marketplaceAccess])
  .inputValidator((data) => z.object({ scriptId: id, versionId: id.optional() }).parse(data))
  .handler(({ data, context }) => marketplace.getDownload(context, data));

export const reportScript = createServerFn({ method: "POST" })
  .middleware([marketplaceAccess])
  .inputValidator((data) => z.object({ scriptId: id, reason: text(2000) }).parse(data))
  .handler(({ data, context }) => marketplace.reportScript(context, data));

// Admin review: each handler checks the admin role again on the server.
export const getReviewQueue = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(({ context }) => marketplace.getReviewQueue(context));

export const reviewVersion = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ versionId: id, approve: z.boolean(), note: text(2000) }).parse(data))
  .handler(({ data, context }) => marketplace.reviewVersion(context, data));

export const removeScript = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ scriptId: id, note: text(2000) }).parse(data))
  .handler(({ data, context }) => marketplace.removeScript(context, data));

export const resolveReport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ reportId: id }).parse(data))
  .handler(({ data, context }) => marketplace.resolveReport(context, data));

export const getOfficialCandidates = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(({ context }) => marketplace.getOfficialCandidates(context));

export const setOfficial = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.strictObject({ scriptId: id, official: z.boolean() }).parse(data))
  .handler(({ data, context }) => marketplace.setOfficial(context, data));
