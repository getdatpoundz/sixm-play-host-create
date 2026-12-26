import { supabaseAdmin } from "@/integrations/supabase/client.server";

import { isFresh, isPermission, parseRooms, type CommandKind } from "./agent";
import type { ActionResult } from "./marketplace";
import { isAdmin, type Caller } from "./marketplace.server";
import {
  LICENSE_PREFIX,
  effectiveCapacity,
  isMode,
  newServerSchema,
  planEditSchema,
  serverDetailsSchema,
  serverMetricsSchema,
  type DashboardData,
  type ManageData,
  type Plan,
  type ServerDetail,
  type ServerSummary,
} from "./servers";

const fail = (error: string) => ({ ok: false as const, error });
const FAILED = "Something went wrong. Please try again.";
const SERVER_COLUMNS =
  "id, owner_id, visibility, slug, name, description, mode, region, language, seats, discord_url, plan_id, license_hint, license_issued_at, created_at";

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
  owner_id: string;
  visibility: string;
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
    online: false,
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

const summary = ({ id, slug, name, mode, seats, capacity, planName, createdAt, online }: ServerDetail): ServerSummary => ({
  id,
  slug,
  name,
  mode,
  seats,
  capacity,
  planName,
  createdAt,
  online,
});

/** Which of these servers have a live agent session and a recent report. */
async function onlineIds(ids: string[]): Promise<Set<string>> {
  if (!ids.length) return new Set();
  const now = Date.now();
  const [sessions, status] = await Promise.all([
    supabaseAdmin.from("server_agent_sessions").select("server_id, expires_at, revoked_at").in("server_id", ids),
    supabaseAdmin.from("server_status").select("server_id, heartbeat_at").in("server_id", ids),
  ]);
  const live = new Set((sessions.data ?? []).filter((row) => !row.revoked_at && Date.parse(row.expires_at) > now).map((row) => row.server_id));
  return new Set((status.data ?? []).filter((row) => live.has(row.server_id) && isFresh(row.heartbeat_at, now)).map((row) => row.server_id));
}

/** The caller's permissions on a server: the owner holds all of them plus "owner"; null means no access. */
async function access(caller: Caller, serverId: string): Promise<string[] | null> {
  const { data, error } = await supabaseAdmin.rpc("server_access", { _account: caller.userId, _server: serverId });
  if (error) throw new Error("access unavailable");
  return Array.isArray(data) ? data : null;
}

async function names(ids: (string | null)[]): Promise<Map<string, string | null>> {
  const unique = [...new Set(ids.filter((id): id is string => typeof id === "string"))];
  if (!unique.length) return new Map();
  const { data } = await supabaseAdmin.from("profiles").select("user_id, display_name").in("user_id", unique);
  return new Map((data ?? []).map((row) => [row.user_id, row.display_name]));
}

export async function getDashboard(caller: Caller): Promise<DashboardData> {
  const [servers, all, scripts, library, admin] = await Promise.all([
    ownServers(caller),
    plans(caller),
    caller.supabase.from("scripts").select("id", { count: "exact", head: true }).eq("creator_id", caller.userId),
    caller.supabase.from("script_downloads").select("script_id", { count: "exact", head: true }).eq("user_id", caller.userId),
    isAdmin(caller),
  ]);
  const starter = all.find((plan) => plan.id === "starter");
  const staffRows = await supabaseAdmin.from("server_staff").select("server_id, permissions, status").eq("account_id", caller.userId);
  const staffIds = (staffRows.data ?? []).map((row) => row.server_id);
  const others = staffIds.length ? await supabaseAdmin.from("servers").select(SERVER_COLUMNS).in("id", staffIds) : { data: [] };
  const otherDetails = (others.data ?? []).map((row) => toDetail(row, all));
  const online = await onlineIds([...servers, ...otherDetails].map((server) => server.id));
  for (const server of [...servers, ...otherDetails]) server.online = online.has(server.id);
  const statusOf = (id: string) => (staffRows.data ?? []).find((row) => row.server_id === id);
  return {
    staffServers: otherDetails.filter((server) => statusOf(server.id)?.status === "active").map(summary),
    invitations: otherDetails
      .filter((server) => statusOf(server.id)?.status === "invited")
      .map((server) => ({ serverId: server.id, serverName: server.name, permissions: statusOf(server.id)?.permissions ?? [] })),
    servers: servers.map(summary),
    serverLimit: starter?.licenseLimit ?? 1,
    planName: starter?.name ?? "Starter",
    publishedScripts: scripts.count ?? 0,
    libraryScripts: library.count ?? 0,
    isAdmin: admin,
  };
}

/** Everything the management pages show, limited to what the caller's role allows. */
export async function getManage(caller: Caller, id: string): Promise<ManageData | null> {
  const permissions = await access(caller, id);
  if (!permissions) return null;
  const isOwner = permissions.includes("owner");
  const can = (permission: string) => permissions.includes(permission);
  const [all, row, session, status] = await Promise.all([
    plans(caller),
    supabaseAdmin.from("servers").select(SERVER_COLUMNS).eq("id", id).maybeSingle(),
    supabaseAdmin.from("server_agent_sessions").select("agent_version, capabilities, expires_at, revoked_at").eq("server_id", id).maybeSingle(),
    supabaseAdmin.from("server_status").select("*").eq("server_id", id).maybeSingle(),
  ]);
  if (!row.data) return null;
  const now = Date.now();
  const live = Boolean(session.data && !session.data.revoked_at && Date.parse(session.data.expires_at) > now);
  const online = live && isFresh(status.data?.heartbeat_at ?? null, now);
  const [players, staff, activity, commands] = await Promise.all([
    can("players") && online
      ? supabaseAdmin.from("server_players").select("account_id, roster_id, ping").eq("server_id", id).eq("online", true).order("roster_id").limit(32)
      : null,
    can("staff") ? supabaseAdmin.from("server_staff").select("account_id, permissions, status").eq("server_id", id).order("created_at") : null,
    can("activity")
      ? supabaseAdmin.from("server_activity").select("id, kind, detail, actor_id, created_at").eq("server_id", id).order("created_at", { ascending: false }).limit(50)
      : null,
    can("announce") || can("kick")
      ? supabaseAdmin
          .from("server_commands")
          .select("id, kind, created_at, expires_at, delivered_at, acked_at, result")
          .eq("server_id", id)
          .order("created_at", { ascending: false })
          .limit(10)
      : null,
  ]);
  const who = await names([
    ...(players?.data ?? []).map((item) => item.account_id),
    ...(staff?.data ?? []).map((item) => item.account_id),
    ...(activity?.data ?? []).map((item) => item.actor_id),
  ]);
  const detail = toDetail(row.data, all);
  detail.online = online;
  if (!isOwner) {
    detail.licenseHint = null;
    detail.licenseIssuedAt = null;
  }
  const planId = row.data.plan_id;
  const plan = all.find((item) => item.id === planId);
  return {
    server: detail,
    role: isOwner ? "owner" : "staff",
    permissions: permissions.filter(isPermission),
    visibility: row.data.visibility === "public" ? "public" : "private",
    canList: plan?.publicListing ?? false,
    capabilities: online ? (session.data?.capabilities ?? []) : [],
    status: status.data
      ? {
          heartbeatAt: status.data.heartbeat_at,
          name: status.data.name,
          address: status.data.address,
          players: Math.min(status.data.active_players, detail.capacity),
          reserved: status.data.reserved_seats,
          capacity: Math.min(status.data.capacity, detail.capacity),
          tickRate: status.data.tick_rate,
          rooms: parseRooms(status.data.rooms),
          version: session.data?.agent_version ?? "",
        }
      : null,
    players: players ? (players.data ?? []).map((item) => ({ accountId: item.account_id, name: who.get(item.account_id) ?? null, rosterId: item.roster_id, ping: item.ping })) : can("players") ? [] : null,
    staff: staff
      ? (staff.data ?? []).map((item) => ({
          accountId: item.account_id,
          name: who.get(item.account_id) ?? null,
          permissions: item.permissions.filter(isPermission),
          status: item.status === "active" ? ("active" as const) : ("invited" as const),
        }))
      : null,
    activity: activity
      ? (activity.data ?? []).map((item) => ({ id: item.id, kind: item.kind, detail: item.detail, actor: item.actor_id ? (who.get(item.actor_id) ?? null) : null, at: item.created_at }))
      : null,
    commands: (commands?.data ?? []).map((item) => ({
      id: item.id,
      kind: item.kind,
      at: item.created_at,
      state: item.acked_at
        ? item.result === "ok"
          ? "Confirmed"
          : item.result === "unsupported"
            ? "Not supported"
            : "Failed"
        : Date.parse(item.expires_at) <= now
          ? "Expired"
          : item.delivered_at
            ? "Sent"
            : "Waiting",
    })),
  };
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
  if (!(await access(caller, input.id))?.includes("settings")) return fail("You do not have permission to change these settings.");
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
    .select("id");
  if (error) {
    console.error("servers updateServer", error.message);
    return fail(FAILED);
  }
  if (!data?.length) return fail("That server was not found.");
  await supabaseAdmin.rpc("server_log", { _server: input.id, _actor: caller.userId, _kind: "settings_saved", _detail: "" });
  return { ok: true };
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

/** Only the owner chooses who can find the server, and only a plan with public listing can be public. */
export async function setVisibility(caller: Caller, input: { id: string; visibility: "private" | "public" }): Promise<ActionResult> {
  if (!(await access(caller, input.id))?.includes("owner")) return fail("Only the owner can change who sees this server.");
  if (input.visibility === "public") {
    const [all, row] = await Promise.all([plans(caller), supabaseAdmin.from("servers").select("plan_id").eq("id", input.id).maybeSingle()]);
    if (!all.find((plan) => plan.id === row.data?.plan_id)?.publicListing) return fail("Your plan does not include a public listing.");
  }
  const { error } = await supabaseAdmin.from("servers").update({ visibility: input.visibility, updated_at: new Date().toISOString() }).eq("id", input.id);
  if (error) {
    console.error("servers setVisibility", error.message);
    return fail(FAILED);
  }
  await supabaseAdmin.rpc("server_log", { _server: input.id, _actor: caller.userId, _kind: "visibility_changed", _detail: input.visibility });
  return { ok: true };
}

const COMMAND_ERRORS: Record<string, string> = {
  forbidden: "You do not have permission for this.",
  offline: "The server is not connected.",
  unsupported: "The connected server does not support this yet.",
  limit: "Too many actions are waiting for the server. Try again shortly.",
  invalid: "Check what you entered. A player must be connected to be removed.",
};

/** Queues an action for the server. It is done only when the server confirms it. */
export async function queueCommand(caller: Caller, input: { id: string; kind: CommandKind; payload: Record<string, string> }): Promise<ActionResult> {
  const { data, error } = await supabaseAdmin.rpc("server_command_queue", { _actor: caller.userId, _server: input.id, _kind: input.kind, _payload: input.payload });
  if (error) {
    console.error("servers queueCommand", error.message);
    return fail(FAILED);
  }
  const result = data as { ok?: boolean; error?: string } | null;
  return result?.ok ? { ok: true } : fail(COMMAND_ERRORS[result?.error ?? ""] ?? FAILED);
}

const STAFF_ERRORS: Record<string, string> = {
  forbidden: "You do not have permission for this.",
  not_found: "No SIXM member has that name.",
  self: "The owner and you already have access.",
  exists: "That member is already invited or on the staff.",
  limit: "A server can have up to 20 staff members.",
  rate_limit: "Too many invitations. Try again in a few minutes.",
  invalid: "Choose at least one permission.",
};

export type StaffInput = {
  id: string;
  action: "invite" | "set" | "remove" | "accept";
  target?: string | undefined;
  username?: string | undefined;
  permissions?: string[] | undefined;
};

export async function staffAction(caller: Caller, input: StaffInput): Promise<ActionResult> {
  const { data, error } = await supabaseAdmin.rpc("server_staff_action", {
    _actor: caller.userId,
    _server: input.id,
    _action: input.action,
    // The generated types have no nullable arguments; the database accepts absent values.
    _target: (input.target ?? null) as string,
    _username: (input.username ?? null) as string,
    _permissions: (input.permissions ?? null) as string[],
  });
  if (error) {
    console.error("servers staffAction", error.message);
    return fail(FAILED);
  }
  const result = data as { ok?: boolean; error?: string } | null;
  if (result?.ok) return { ok: true };
  if (result?.error === "not_found" && input.action !== "invite") return fail("That invitation or staff member no longer exists.");
  return fail(STAFF_ERRORS[result?.error ?? ""] ?? FAILED);
}

const MAX_FAVOURITES = 100;

export async function getFavourites(caller: Caller): Promise<string[]> {
  const { data } = await supabaseAdmin.from("server_favourites").select("server_id").eq("account_id", caller.userId).limit(MAX_FAVOURITES);
  return (data ?? []).map((row) => row.server_id);
}

export async function setFavourite(caller: Caller, input: { serverId: string; on: boolean }): Promise<ActionResult> {
  if (!input.on) {
    await supabaseAdmin.from("server_favourites").delete().eq("account_id", caller.userId).eq("server_id", input.serverId);
    return { ok: true };
  }
  const existing = await supabaseAdmin.from("server_favourites").select("server_id", { count: "exact", head: true }).eq("account_id", caller.userId);
  if ((existing.count ?? 0) >= MAX_FAVOURITES) return fail("You can save up to 100 servers.");
  const { error } = await supabaseAdmin.from("server_favourites").upsert({ account_id: caller.userId, server_id: input.serverId });
  return error ? fail("That server could not be saved.") : { ok: true };
}

/** Aggregates only, scoped again in the database. No player identifiers or public statistics endpoint. */
export async function getMetrics(caller: Caller, id: string) {
  if (!(await access(caller, id))?.includes("activity")) return null;
  const { data, error } = await supabaseAdmin.rpc("server_metrics", { _actor: caller.userId, _server: id });
  if (error) throw new Error("Statistics could not load");
  if (data === null) return null;
  return serverMetricsSchema.parse(data);
}
