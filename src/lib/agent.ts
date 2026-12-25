import { z } from "zod";

import { LICENSE_PATTERN } from "./servers";

// Client-safe rules for the SIXM server agent API (protocol 1) and for what staff may do on a server.
// The agent is the outbound connection a SIXM server opens to the cloud. Game traffic never passes through it.

export const AGENT_PROTOCOL = 1;
export const AGENT_BASE_PATH = "/api/public/sixm-agent/v1";
export const AGENT_ACTIONS = ["register", "heartbeat", "ack", "verify-player"] as const;
export type AgentAction = (typeof AGENT_ACTIONS)[number];
export const SESSION_TOKEN = /^sixm_agent_[0-9a-f]{64}$/;
export const HEARTBEAT_SECONDS = 30;
/** A server counts as connected while its last report is younger than this. */
export const STALE_AFTER_SECONDS = 90;

export const CAPABILITIES = ["status", "players", "announce", "kick"] as const;
export type Capability = (typeof CAPABILITIES)[number];

export const PERMISSIONS = {
  players: "See players",
  announce: "Send announcements",
  kick: "Remove players",
  settings: "Edit settings",
  activity: "See activity",
  staff: "Manage staff",
} as const;
export type Permission = keyof typeof PERMISSIONS;
export const PERMISSION_IDS = Object.keys(PERMISSIONS) as Permission[];
export const isPermission = (value: unknown): value is Permission => typeof value === "string" && Object.hasOwn(PERMISSIONS, value);

const seats = z.number().int().min(0).max(32);
const ADDRESS = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3}):(\d{4,5})$/;

/** IPv4 and port, as Direct Connect in the launcher accepts it. */
export function isServerAddress(value: string): boolean {
  const match = ADDRESS.exec(value);
  if (!match) return false;
  const port = Number(match[5]);
  return match.slice(1, 5).every((part) => Number(part) <= 255) && port >= 1024 && port <= 65535;
}

export const registerSchema = z.strictObject({
  license: z.string().regex(LICENSE_PATTERN),
  version: z.string().trim().min(1).max(40),
  protocol: z.number().int(),
  capabilities: z.array(z.string().max(40)).max(32).default([]),
});

export const heartbeatSchema = z.strictObject({
  name: z.string().max(60).default(""),
  address: z.string().refine(isServerAddress).nullable().default(null),
  players: seats,
  reserved: seats,
  capacity: seats,
  tickRate: z.number().int().min(1).max(240).nullable().default(null),
  rooms: z
    .array(z.strictObject({ id: z.string().regex(/^[a-z0-9-]{1,32}$/), name: z.string().max(60), players: seats, capacity: seats }))
    .max(3)
    .default([]),
  roster: z
    .array(z.strictObject({ accountId: z.string().uuid(), id: z.number().int().min(0).max(999), ping: z.number().int().min(-1).max(99999) }))
    .max(32)
    .default([]),
});

export const ackSchema = z.strictObject({
  id: z.string().uuid(),
  result: z.enum(["ok", "failed", "unsupported"]),
  detail: z.string().max(200).default(""),
});

export const verifyPlayerSchema = z.strictObject({ ticket: z.string().regex(/^[0-9a-f]{64}$/) });

export type CommandKind = "announce" | "kick";

/** Whether a live control may be used, and the reason shown when it may not. */
export function controlState(
  kind: CommandKind,
  context: { online: boolean; capabilities: readonly string[]; permissions: readonly string[] },
): { enabled: boolean; reason: string | null } {
  if (!context.permissions.includes(kind)) return { enabled: false, reason: "You do not have permission for this." };
  if (!context.online) return { enabled: false, reason: "The server is not connected." };
  if (!context.capabilities.includes(kind)) return { enabled: false, reason: "The connected server does not support this yet." };
  return { enabled: true, reason: null };
}

/** A staff manager who is not the owner can hand out only what they hold, and never staff management. */
export function grantable(holder: readonly string[], isOwner: boolean): Permission[] {
  return PERMISSION_IDS.filter((id) => (isOwner ? true : id !== "staff" && holder.includes(id)));
}

export function isFresh(heartbeatAt: string | null, now: number): boolean {
  if (!heartbeatAt) return false;
  const at = Date.parse(heartbeatAt);
  return Number.isFinite(at) && now - at < STALE_AFTER_SECONDS * 1000;
}

export type Room = { id: string; name: string; players: number; capacity: number };

export function parseRooms(value: unknown): Room[] {
  if (!Array.isArray(value)) return [];
  const rooms: Room[] = [];
  for (const item of value.slice(0, 3)) {
    if (typeof item !== "object" || item === null) continue;
    const row = item as Record<string, unknown>;
    const id = row["id"];
    const name = row["name"];
    const players = row["players"];
    const capacity = row["capacity"];
    if (typeof id !== "string" || typeof players !== "number" || typeof capacity !== "number") continue;
    const cap = Math.max(0, Math.min(32, Math.trunc(capacity)));
    rooms.push({ id, name: typeof name === "string" ? name : id, players: Math.max(0, Math.min(cap, Math.trunc(players))), capacity: cap });
  }
  return rooms;
}

export const ACTIVITY_LABEL: Record<string, string> = {
  agent_connected: "Server connected",
  license_replaced: "License replaced",
  settings_saved: "Settings saved",
  visibility_changed: "Visibility changed",
  staff_invited: "Staff invited",
  staff_joined: "Staff invitation accepted",
  staff_left: "Staff member left",
  staff_changed: "Staff permissions changed",
  staff_removed: "Staff member removed",
  command_queued: "Action sent",
  command_ok: "Action confirmed by the server",
  command_failed: "Action failed on the server",
  command_unsupported: "Action not supported by the server",
};
