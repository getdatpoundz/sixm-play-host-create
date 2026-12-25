import { supabaseAdmin } from "@/integrations/supabase/client.server";

import type { ActionResult } from "./marketplace";
import { isAdmin, type Caller } from "./marketplace.server";
import {
  LICENSE_PREFIX,
  effectiveCapacity,
  isMode,
  newServerSchema,
  planEditSchema,
  serverDetailsSchema,
  type DashboardData,
  type Plan,
  type ServerDetail,
  type ServerSummary,
} from "./servers";

const fail = (error: string) => ({ ok: false as const, error });
const FAILED = "Something went wrong. Please try again.";
const SERVER_COLUMNS =
  "id, slug, name, description, mode, region, language, seats, discord_url, plan_id, license_hint, license_issued_at, created_at";

type PlanRow = {
  id: string;
  name: string;
  price_cents: number;
  slot_limit: number;
  slots_open_ended: boolean;
  license_limit: number | null;
  public_listing: boolean;
  purchasable: boolean;
};

const toPlan = (row: PlanRow): Plan => ({
  id: row.id,
  name: row.name,
  priceCents: row.price_cents,
  slotLimit: row.slot_limit,
  slotsOpenEnded: row.slots_open_ended,
  licenseLimit: row.license_limit,
  publicListing: row.public_listing,
  purchasable: row.purchasable,
});

async function plans(caller: Caller): Promise<Plan[]> {
  const { data, error } = await caller.supabase
    .from("membership_plans")
    .select("id, name, price_cents, slot_limit, slots_open_ended, license_limit, public_listing, purchasable")
    .order("sort");
  if (error) throw new Error("plans unavailable");
  return (data ?? []).map(toPlan);
}

/** A new license and the one-way fingerprint that is stored instead of it. */
async function newLicense(): Promise<{ license: string; verifier: string; hint: string }> {
  const bytes = crypto.getRandomValues(new Uint8Array(20));
  const hex = (buffer: Uint8Array) => Array.from(buffer, (byte) => byte.toString(16).padStart(2, "0")).join("");
  const license = `${LICENSE_PREFIX}${hex(bytes)}`;
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(license));
  return { license, verifier: hex(new Uint8Array(digest)), hint: license.slice(-4) };
}

type ServerRow = {
  id: string;
  slug: string;
  name: string;
  description: string;
  mode: string;
  region: string;
  language: string;
  seats: number;
  discord_url: string | null;
  plan_id: string;
  license_hint: string | null;
  license_issued_at: string | null;
  created_at: string;
};

function toDetail(row: ServerRow, all: Plan[]): ServerDetail {
  const plan = all.find((item) => item.id === row.plan_id);
  const mode = isMode(row.mode) ? row.mode : "rp";
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    mode,
    seats: row.seats,
    capacity: effectiveCapacity(plan?.slotLimit ?? 0, mode, row.seats),
    planName: plan?.name ?? "Starter",
    createdAt: row.created_at,
    description: row.description,
    region: row.region,
    language: row.language,
    discordUrl: row.discord_url ?? "",
    licenseHint: row.license_hint,
    licenseIssuedAt: row.license_issued_at,
  };
}

// Admins may read every server through the database rule, so the owner filter is always explicit here.
async function ownServers(caller: Caller): Promise<ServerDetail[]> {
  const [all, rows] = await Promise.all([
    plans(caller),
    caller.supabase.from("servers").select(SERVER_COLUMNS).eq("owner_id", caller.userId).order("created_at"),
  ]);
  if (rows.error) throw new Error("servers unavailable");
  return (rows.data ?? []).map((row) => toDetail(row, all));
}

const summary = ({ id, slug, name, mode, seats, capacity, planName, createdAt }: ServerDetail): ServerSummary => ({
  id,
  slug,
  name,
  mode,
  seats,
  capacity,
  planName,
  createdAt,
});

export async function getDashboard(caller: Caller): Promise<DashboardData> {
  const [servers, all, scripts, library, admin] = await Promise.all([
    ownServers(caller),
    plans(caller),
    caller.supabase.from("scripts").select("id", { count: "exact", head: true }).eq("creator_id", caller.userId),
    caller.supabase.from("script_downloads").select("script_id", { count: "exact", head: true }).eq("user_id", caller.userId),
    isAdmin(caller),
  ]);
  const starter = all.find((plan) => plan.id === "starter");
  return {
    servers: servers.map(summary),
    serverLimit: starter?.licenseLimit ?? 1,
    planName: starter?.name ?? "Starter",
    publishedScripts: scripts.count ?? 0,
    libraryScripts: library.count ?? 0,
    isAdmin: admin,
  };
}

export async function getServer(caller: Caller, id: string): Promise<ServerDetail | null> {
  return (await ownServers(caller)).find((server) => server.id === id) ?? null;
}

/** Creates the server and its license in one step; the full license is returned this once and never stored. */
export async function createServer(caller: Caller, input: unknown): Promise<ActionResult<{ id: string; license: string }>> {
  const parsed = newServerSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the server details.");
  const value = parsed.data;
  const issued = await newLicense();
  const { data, error } = await supabaseAdmin.rpc("server_create", {
    _owner: caller.userId,
    _slug: value.slug,
    _name: value.name,
    _description: value.description,
    _mode: value.mode,
    _region: value.region,
    _language: value.language,
    _seats: value.seats,
    // The generated type has no nullable arguments; the database accepts an absent invite link.
    _discord: (value.discordUrl || null) as string,
    _verifier: issued.verifier,
    _hint: issued.hint,
  });
  if (error) {
    console.error("servers createServer", error.message);
    return fail(FAILED);
  }
  const result = data as { ok?: boolean; id?: string; error?: string } | null;
  if (result?.ok && typeof result.id === "string") return { ok: true, id: result.id, license: issued.license };
  if (result?.error === "limit") return fail("Your plan includes one server license, and it is already in use.");
  if (result?.error === "slug") return fail("That address name is already taken. Choose another one.");
  return fail("Check the server details.");
}

export async function updateServer(caller: Caller, input: { id: string; details: unknown }): Promise<ActionResult> {
  const parsed = serverDetailsSchema.safeParse(input.details);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Check the server details.");
  const value = parsed.data;
  const { data, error } = await supabaseAdmin
    .from("servers")
    .update({
      name: value.name,
      description: value.description,
      mode: value.mode,
      region: value.region,
      language: value.language,
      seats: value.seats,
      discord_url: value.discordUrl || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.id)
    .eq("owner_id", caller.userId)
    .select("id");
  if (error) {
    console.error("servers updateServer", error.message);
    return fail(FAILED);
  }
  return data?.length ? { ok: true } : fail("That server was not found.");
}

/** Replaces the license; the old one stops matching immediately. */
export async function rotateLicense(caller: Caller, id: string): Promise<ActionResult<{ license: string }>> {
  const issued = await newLicense();
  const { data, error } = await supabaseAdmin.rpc("server_license_rotate", {
    _owner: caller.userId,
    _server: id,
    _verifier: issued.verifier,
    _hint: issued.hint,
  });
  if (error) {
    console.error("servers rotateLicense", error.message);
    return fail(FAILED);
  }
  return data === true ? { ok: true, license: issued.license } : fail("That server was not found.");
}

export async function savePlan(caller: Caller, input: unknown): Promise<ActionResult> {
  if (!(await isAdmin(caller))) return fail("Only an admin can change plans.");
  const parsed = planEditSchema.safeParse(input);
  if (!parsed.success) return fail("Check the plan values.");
  const value = parsed.data;
  const { data, error } = await supabaseAdmin
    .from("membership_plans")
    .update({
      price_cents: value.priceCents,
      slot_limit: value.slotLimit,
      license_limit: value.licenseLimit,
      updated_at: new Date().toISOString(),
    })
    .eq("id", value.id)
    .select("id");
  if (error) {
    console.error("servers savePlan", error.message);
    return fail(FAILED);
  }
  return data?.length ? { ok: true } : fail("That plan was not found.");
}
