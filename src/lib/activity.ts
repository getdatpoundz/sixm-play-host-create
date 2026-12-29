// Shared rules for live visits and the activity log. Safe for the browser: no secrets, no database access.
import { z } from "zod";

import { adminActionLabel, adminTargetLabel } from "./admin";

export const VISIT_BEAT_MS = 30_000;
export const LIVE_REFRESH_MS = 5_000;
export const ACTIVITY_REFRESH_MS = 15_000;
export const ACTIVITY_PAGE_SIZE = 50;

/** The page address without its query, which can hold one-time codes. */
export const visitSchema = z.object({
  id: z.string().uuid(),
  path: z.string().regex(/^\/[^\s?#]{0,199}$/),
  leave: z.boolean(),
});

/** Admin pages are never counted: watching the list would otherwise show up in it. */
export function isCountedPath(path: string): boolean {
  return path !== "/admin" && !path.startsWith("/admin/") && path !== "/marketplace/review";
}

export function isBot(agent: string): boolean {
  return !agent || /bot|crawl|spider|slurp|headless|preview|facebookexternalhit|lighthouse/i.test(agent);
}

export function deviceOf(agent: string): "Phone" | "Tablet" | "Computer" {
  if (/ipad|tablet|android(?!.*mobile)/i.test(agent)) return "Tablet";
  return /mobi|iphone|android/i.test(agent) ? "Phone" : "Computer";
}

export const liveSchema = z.object({
  now: z.number(),
  visits: z.number(),
  pages: z.number(),
  items: z.array(
    z.object({ id: z.string(), path: z.string(), pages: z.number(), device: z.string(), country: z.string().nullable(), startedAt: z.string() }),
  ),
});
export type LiveVisits = z.infer<typeof liveSchema>;

export const ACTIVITY_FILTERS = {
  all: "All activity",
  accounts: "Accounts",
  discord: "Discord",
  scripts: "Scripts",
  servers: "Servers",
  partners: "Partnerships",
  admin: "Admin changes",
  visits: "Visits",
} as const;
export type ActivityFilter = keyof typeof ACTIVITY_FILTERS;
export const ACTIVITY_FILTER_IDS = Object.keys(ACTIVITY_FILTERS) as ActivityFilter[];
export function isActivityFilter(value: unknown): value is ActivityFilter {
  return typeof value === "string" && Object.hasOwn(ACTIVITY_FILTERS, value);
}

export type ActivityItem = { id: string; at: string; category: string; kind: string; who: string | null; detail: string };
export type ActivityPage = { items: ActivityItem[]; more: boolean };

const KINDS: Record<string, string> = {
  signup: "Signed up",
  confirmed: "Confirmed their email",
  signin: "Signed in",
  discord_connected: "Connected Discord, not in the server yet",
  discord_member: "Connected Discord as a server member",
  discord_joined: "Joined the Discord server",
  discord_left: "Left the Discord server",
  discord_disconnected: "Disconnected Discord",
  script_download: "Downloaded",
  script_version: "Uploaded",
  script_report: "Reported",
  server_created: "Created server",
  partner_inquiry: "Sent a partnership enquiry for",
  beta_draw: "Ran a beta draw:",
  visit: "Opened",
};

export function describeActivity(item: ActivityItem): { who: string; what: string; detail: string } {
  if (item.category === "admin" && item.kind !== "beta_draw") {
    return { who: item.who ?? "", what: adminActionLabel(item.kind), detail: adminTargetLabel(item.kind, item.detail) };
  }
  const fallback = item.kind.charAt(0).toUpperCase() + item.kind.slice(1).replaceAll("_", " ");
  const nobody = item.category === "visits" ? "Visitor" : item.category === "servers" ? "Server" : "Deleted account";
  return { who: item.who ?? nobody, what: KINDS[item.kind] ?? fallback, detail: item.detail };
}

/** "Sweden" for SE; the code itself when the browser does not know it. */
export function countryName(code: string | null): string {
  if (!code) return "Unknown";
  try {
    return new Intl.DisplayNames("en", { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

export function timeOnSite(startedAt: string, now: number): string {
  const minutes = Math.max(0, Math.floor((now - Date.parse(startedAt)) / 60_000));
  if (minutes < 1) return "Under 1 min";
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}
