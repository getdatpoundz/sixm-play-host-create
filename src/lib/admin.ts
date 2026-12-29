// Shared admin-panel rules and types. Safe for the browser: no secrets, no database access.
import { FEATURES, type FeatureId } from "./features";
import type { TesterStatus } from "./tester";

export const ACCOUNT_PAGE_SIZE = 50;

export const ACCOUNT_FILTERS = ["all", "confirmed", "unconfirmed", "suspended", "admins", "testers", "tester_requests"] as const;
export const DISCORD_FILTERS = ["discord_connected", "discord_member", "discord_outside", "discord_none"] as const;
export type DiscordFilter = (typeof DISCORD_FILTERS)[number];
export type AccountFilter = (typeof ACCOUNT_FILTERS)[number] | DiscordFilter;
export const FILTER_LABELS: Record<AccountFilter, string> = {
  all: "All",
  confirmed: "Confirmed",
  unconfirmed: "Not confirmed",
  suspended: "Suspended",
  admins: "Admins",
  testers: "Beta testers",
  tester_requests: "Beta requests",
  discord_connected: "Discord connected",
  discord_member: "In the Discord server",
  discord_outside: "Connected, not in the server",
  discord_none: "Discord not connected",
};
export function isAccountFilter(value: unknown): value is AccountFilter {
  return typeof value === "string" && ([...ACCOUNT_FILTERS, ...DISCORD_FILTERS] as readonly string[]).includes(value);
}

/** Registration period in days; 0 means any time. */
export const PERIODS = [0, 1, 7, 30] as const;
export const PERIOD_LABELS: Record<number, string> = { 0: "Any time", 1: "Last 24 hours", 7: "Last 7 days", 30: "Last 30 days" };
export function cleanPeriod(value: unknown): number {
  return typeof value === "number" && (PERIODS as readonly number[]).includes(value) ? value : 0;
}

export type AccountQuery = { q: string; filter: AccountFilter; days: number; page: number };

export type SignupStats = {
  total: number;
  today: number;
  last7: number;
  last30: number;
  confirmed: number;
  suspended: number;
  daily: { day: string; count: number }[];
};

export type AccountRow = {
  id: string;
  email: string;
  registeredAt: string;
  confirmed: boolean;
  lastSeenAt: string | null;
  suspended: boolean;
  admin: boolean;
  scripts: number;
  /** Null for every account that was never queued for or given beta access. */
  tester: TesterStatus | null;
  /** People who signed up through this account's invite link and confirmed their email. */
  invites: number;
  /** Invites with both confirmed email and verified Discord membership; each is one extra ticket. */
  qualifiedInvites: number;
  /** The same total the draw uses, Discord bonus included. Null for an unconfirmed or suspended account. */
  tickets: number | null;
  /** Picked in a beta draw. */
  selected: boolean;
  /** Null when no Discord account is connected. Membership is what the last check found; the name is empty until one is known. */
  discord: { member: boolean; name: string; checkedAt: string } | null;
};

/** Counted over every account, whatever is filtered. */
export type DiscordCounts = Record<DiscordFilter, number>;
export type AccountList = { items: AccountRow[]; total: number; page: number; discord: DiscordCounts };

export const ADMIN_ACTIONS = ["suspend", "reactivate", "delete", "grant_admin", "revoke_admin", "grant_tester", "revoke_tester", "deny_tester"] as const;
export type AdminAction = (typeof ADMIN_ACTIONS)[number];
export const ACTION_LABELS: Record<AdminAction, string> = {
  suspend: "Suspended",
  reactivate: "Reactivated",
  delete: "Deleted",
  grant_admin: "Gave admin access to",
  revoke_admin: "Removed admin access from",
  grant_tester: "Approved beta access for",
  revoke_tester: "Removed beta access from",
  deny_tester: "Denied beta access for",
};

/** Feature changes store the feature's id where other changes store an account. */
export function adminTargetLabel(action: string, target: string): string {
  return action.endsWith("_feature") && target in FEATURES ? FEATURES[target as FeatureId].name : target;
}

export function adminActionLabel(action: string): string {
  if (action === "start_signup_rules") return "Started new signup rules:";
  if (action === "enable_discord_bonus") return "Turned on:";
  if (action === "disable_discord_bonus") return "Turned off:";
  if (action === "open_feature") return "Opened to everyone:";
  if (action === "close_feature") return "Closed to the public:";
  return (ADMIN_ACTIONS as readonly string[]).includes(action) ? ACTION_LABELS[action as AdminAction] : action;
}

export type AdminLogItem = { id: string; adminEmail: string; action: string; targetEmail: string; createdAt: string };

export type AdminOverview = {
  stats: SignupStats;
  pendingReviews: number;
  openReports: number;
  testerRequests: number;
  log: AdminLogItem[];
};

export type ActionTarget = { isSelf: boolean; admin: boolean; confirmed: boolean; scripts: number; tester?: TesterStatus | null };

/**
 * Why an admin action is refused, or null when it is allowed.
 * These rules keep at least one working admin and never orphan marketplace scripts.
 */
export function blockedReason(action: AdminAction, target: ActionTarget): string | null {
  if (target.isSelf && (action === "suspend" || action === "delete" || action === "revoke_admin")) {
    return "You cannot do that to your own account.";
  }
  if (target.admin && (action === "suspend" || action === "delete")) {
    return "Remove admin access from this account first.";
  }
  if (action === "delete" && target.scripts > 0) {
    return "This account has scripts in the marketplace. Suspend it instead.";
  }
  if (action === "grant_admin" && !target.confirmed) {
    return "Only accounts with a confirmed email can become admins.";
  }
  if (action === "grant_tester" && target.tester === "approved") {
    return "This account already has beta access.";
  }
  if (action === "grant_tester" && (target.tester !== "pending" || !target.confirmed)) {
    return "A confirmed account with a pending beta request is required.";
  }
  if (action === "revoke_tester" && target.tester !== "approved") {
    return "This account has no beta access to remove.";
  }
  if (action === "deny_tester" && target.tester !== "pending") {
    return "This account has no beta request waiting.";
  }
  return null;
}

function csvCell(value: string): string {
  // A leading =, +, - or @ would run as a formula when the file is opened in a spreadsheet.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export function accountsToCsv(rows: AccountRow[]): string {
  const lines = [["email", "registered_at", "email_confirmed", "last_sign_in_at", "suspended", "admin", "scripts", "discord", "discord_name"].join(",")];
  for (const row of rows) {
    lines.push(
      [
        row.email,
        row.registeredAt,
        row.confirmed ? "yes" : "no",
        row.lastSeenAt ?? "",
        row.suspended ? "yes" : "no",
        row.admin ? "yes" : "no",
        String(row.scripts),
        row.discord ? (row.discord.member ? "in_server" : "connected_not_in_server") : "not_connected",
        row.discord?.name ?? "",
      ]
        .map(csvCell)
        .join(","),
    );
  }
  return `${lines.join("\r\n")}\r\n`;
}
