import { z } from "zod";

import { supabaseAdmin } from "@/integrations/supabase/client.server";

import {
  ACCOUNT_PAGE_SIZE,
  accountsToCsv,
  blockedReason,
  cleanPeriod,
  isAccountFilter,
  type AccountList,
  type AccountRow,
  type AdminAction,
  type AdminOverview,
  type DiscordCounts,
} from "./admin";
import type { ActionResult } from "./marketplace";
import { isAdmin, type Caller } from "./marketplace.server";
import { removeAvatarFiles } from "./profile.server";
import { isTesterStatus } from "./tester";

/** The signed-in admin; `email` is only used for the admin log. */
export type AdminCaller = Caller & { email: string };
type Filters = { q: string; filter: string; days: number };

const fail = (error: string) => ({ ok: false as const, error });
const NOT_ADMIN = "Only SIXM admins can do that.";

const statsSchema = z.object({
  total: z.number(),
  today: z.number(),
  last7: z.number(),
  last30: z.number(),
  confirmed: z.number(),
  suspended: z.number(),
  daily: z.array(z.object({ day: z.string(), count: z.number() })),
});

export async function getOverview(caller: Caller): Promise<AdminOverview | null> {
  if (!(await isAdmin(caller))) return null;
  const [stats, reviews, reports, testers, log] = await Promise.all([
    supabaseAdmin.rpc("admin_signup_stats"),
    caller.supabase.from("script_versions").select("id", { count: "exact", head: true }).eq("status", "pending"),
    caller.supabase.from("script_reports").select("id", { count: "exact", head: true }).eq("status", "open"),
    caller.supabase.from("tester_access").select("user_id", { count: "exact", head: true }).eq("status", "pending"),
    caller.supabase
      .from("admin_actions")
      .select("id, admin_email, action, target_email, created_at")
      .order("created_at", { ascending: false })
      .limit(20),
  ]);
  const parsed = statsSchema.safeParse(stats.data);
  if (stats.error || !parsed.success || log.error) {
    console.error("admin getOverview", stats.error?.message, log.error?.message);
    throw new Error("Could not load the admin overview");
  }
  return {
    stats: parsed.data,
    pendingReviews: reviews.count ?? 0,
    openReports: reports.count ?? 0,
    testerRequests: testers.count ?? 0,
    log: (log.data ?? []).map((row) => ({
      id: row.id,
      adminEmail: row.admin_email,
      action: row.action,
      targetEmail: row.target_email,
      createdAt: row.created_at,
    })),
  };
}

async function fetchAccounts(filters: Filters, limit: number, offset: number, withInvites = false): Promise<{ items: AccountRow[]; total: number }> {
  const { data, error } = await supabaseAdmin.rpc("admin_list_accounts", {
    _search: filters.q.trim().slice(0, 200),
    _filter: isAccountFilter(filters.filter) ? filters.filter : "all",
    _days: cleanPeriod(filters.days),
    _limit: limit,
    _offset: offset,
  });
  if (error) {
    console.error("admin_list_accounts", error.message);
    throw new Error("Could not load accounts");
  }
  const rows = data ?? [];
  // Invite figures for the accounts on this page only; the export does not carry them.
  const counts = new Map<string, number>();
  const qualifiedCounts = new Map<string, number>();
  const ticketCounts = new Map<string, number>();
  const selected = new Set<string>();
  const discord = new Map<string, AccountRow["discord"]>();
  if (rows.length) {
    const links = await supabaseAdmin.rpc("admin_discord_status", { _ids: rows.map((row) => row.account_id) });
    if (links.error) throw new Error("Could not load Discord status");
    for (const row of links.data) discord.set(row.account_id, { member: row.member, name: row.discord_name, checkedAt: row.checked_at });
  }
  if (withInvites && rows.length) {
    const invites = await supabaseAdmin.rpc("admin_invite_counts", { _ids: rows.map((row) => row.account_id) });
    if (invites.error) {
      console.error("admin_invite_counts", invites.error.message);
      throw new Error("Could not load accounts");
    }
    for (const row of invites.data ?? []) counts.set(row.account_id, Number(row.confirmed));
    const qualified = await supabaseAdmin.rpc("admin_qualified_invites", { _ids: rows.map((row) => row.account_id) });
    if (qualified.error) throw new Error("Could not load qualified invites");
    for (const row of qualified.data ?? []) qualifiedCounts.set(row.account_id, row.qualified);
    const tickets = await supabaseAdmin.rpc("admin_beta_tickets", { _ids: rows.map((row) => row.account_id) });
    if (tickets.error) throw new Error("Could not load beta tickets");
    for (const row of tickets.data ?? []) ticketCounts.set(row.account_id, row.tickets);
    const winners = await supabaseAdmin.from("beta_draw_winners").select("user_id").in("user_id", rows.map((row) => row.account_id));
    if (winners.error) throw new Error("Could not load beta selections");
    for (const row of winners.data) selected.add(row.user_id);
  }
  return {
    total: Number(rows[0]?.total_count ?? 0),
    items: rows.map((row) => ({
      id: row.account_id,
      email: row.account_email,
      registeredAt: row.registered_at,
      confirmed: Boolean(row.confirmed_at),
      lastSeenAt: row.last_seen_at,
      suspended: row.is_suspended,
      admin: row.is_admin,
      scripts: Number(row.script_count),
      tester: isTesterStatus(row.tester_status) ? row.tester_status : null,
      invites: counts.get(row.account_id) ?? 0,
      qualifiedInvites: qualifiedCounts.get(row.account_id) ?? 0,
      tickets: ticketCounts.get(row.account_id) ?? null,
      selected: selected.has(row.account_id),
      discord: discord.get(row.account_id) ?? null,
    })),
  };
}

async function countDiscord(): Promise<DiscordCounts> {
  const links = () => supabaseAdmin.from("discord_links").select("user_id", { count: "exact", head: true });
  const [connected, member, stats] = await Promise.all([links(), links().eq("member", true), supabaseAdmin.rpc("admin_signup_stats")]);
  const parsed = statsSchema.safeParse(stats.data);
  if (connected.error || member.error || connected.count === null || member.count === null || !parsed.success) {
    throw new Error("Could not count Discord connections");
  }
  return {
    discord_connected: connected.count,
    discord_member: member.count,
    discord_outside: connected.count - member.count,
    discord_none: Math.max(0, parsed.data.total - connected.count),
  };
}

export async function listAccounts(caller: Caller, input: Filters & { page: number }): Promise<AccountList | null> {
  if (!(await isAdmin(caller))) return null;
  const page = Math.max(1, Math.min(10000, Math.floor(input.page) || 1));
  const [result, discord] = await Promise.all([fetchAccounts(input, ACCOUNT_PAGE_SIZE, (page - 1) * ACCOUNT_PAGE_SIZE, true), countDiscord()]);
  return { ...result, page, discord };
}

const EXPORT_BATCH = 1000;
const EXPORT_MAX_BATCHES = 100;

export async function exportAccounts(caller: Caller, input: Filters): Promise<ActionResult<{ csv: string; count: number }>> {
  if (!(await isAdmin(caller))) return fail(NOT_ADMIN);
  const all: AccountRow[] = [];
  for (let batch = 0; batch < EXPORT_MAX_BATCHES; batch += 1) {
    const { items } = await fetchAccounts(input, EXPORT_BATCH, all.length);
    all.push(...items);
    if (items.length < EXPORT_BATCH) break;
  }
  return { ok: true, csv: accountsToCsv(all), count: all.length };
}

export async function accountAction(caller: AdminCaller, input: { userId: string; action: AdminAction }): Promise<ActionResult> {
  if (!(await isAdmin(caller))) return fail(NOT_ADMIN);
  const [user, role, scripts, tester] = await Promise.all([
    supabaseAdmin.auth.admin.getUserById(input.userId),
    supabaseAdmin.from("user_roles").select("id").eq("user_id", input.userId).eq("role", "admin").maybeSingle(),
    supabaseAdmin.from("scripts").select("id", { count: "exact", head: true }).eq("creator_id", input.userId),
    supabaseAdmin.from("tester_access").select("status").eq("user_id", input.userId).maybeSingle(),
  ]);
  if (user.error || !user.data.user) return fail("That account could not be found.");
  if (role.error || scripts.error || tester.error) return fail("Something went wrong. Try again.");
  const target = user.data.user;
  const blocked = blockedReason(input.action, {
    isSelf: target.id === caller.userId,
    admin: Boolean(role.data),
    confirmed: Boolean(target.email_confirmed_at),
    scripts: scripts.count ?? 0,
    tester: isTesterStatus(tester.data?.status) ? tester.data.status : null,
  });
  if (blocked) return fail(blocked);

  if (input.action === "suspend" || input.action === "reactivate") {
    const { error } = await supabaseAdmin.auth.admin.updateUserById(target.id, {
      ban_duration: input.action === "suspend" ? "876000h" : "none",
    });
    if (error) return fail("The account could not be updated. Try again.");
  } else if (input.action === "grant_admin") {
    const { error } = await supabaseAdmin.from("user_roles").insert({ user_id: target.id, role: "admin" });
    if (error && error.code !== "23505") return fail("Admin access could not be given. Try again.");
  } else if (input.action === "revoke_admin") {
    const { error } = await supabaseAdmin.from("user_roles").delete().eq("user_id", target.id).eq("role", "admin");
    if (error) return fail("Admin access could not be removed. Try again.");
  } else if (input.action === "grant_tester") {
    // The database checks the admin, the account and the pending request once more in one step.
    const approved = await supabaseAdmin.rpc("beta_approve", { _user: target.id, _admin: caller.userId });
    if (approved.error) return fail("Beta access could not be changed. Try again.");
    if (!approved.data) return fail("This account is no longer waiting for approval. Reload the page and check it again.");
  } else if (input.action === "revoke_tester" || input.action === "deny_tester") {
    // The grant is stored for the account's user ID; the admin deciding it comes from the verified session.
    const now = new Date().toISOString();
    const { error } = await supabaseAdmin.from("tester_access").upsert(
      {
        user_id: target.id,
        status: "revoked",
        decided_at: now,
        decided_by: caller.userId,
        updated_at: now,
      },
      { onConflict: "user_id" },
    );
    if (error) {
      console.error("admin tester_access", error.message);
      return fail("Beta access could not be changed. Try again.");
    }
  } else {
    await supabaseAdmin.from("tester_access").delete().eq("user_id", target.id);
    await supabaseAdmin.from("invites").delete().or(`invited_id.eq.${target.id},inviter_id.eq.${target.id}`);
    await supabaseAdmin.from("invite_codes").delete().eq("user_id", target.id);
    await supabaseAdmin.from("script_downloads").delete().eq("user_id", target.id);
    await supabaseAdmin.from("creators").delete().eq("user_id", target.id);
    const { error } = await supabaseAdmin.auth.admin.deleteUser(target.id);
    if (error) {
      console.error("admin deleteUser", error.message);
      return fail("The account could not be deleted. Try again.");
    }
    // The profile row goes with the account; its stored pictures are removed here.
    await removeAvatarFiles(target.id);
  }

  const logged = await supabaseAdmin.from("admin_actions").insert({
    admin_id: caller.userId,
    admin_email: caller.email,
    action: input.action,
    target_user_id: target.id,
    target_email: target.email ?? "",
  });
  if (logged.error) console.error("admin_actions", logged.error.message);
  return { ok: true };
}
