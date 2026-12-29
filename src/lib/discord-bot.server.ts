// The SIXM bot: joins consenting members and keeps the one SIXM Verified role in step. Nothing here is logged.
import { z } from "zod";

import { supabaseAdmin } from "@/integrations/supabase/client.server";

import { snowflake } from "./discord";

const API = "https://discord.com/api/v10";
const ROLE_BATCH = 20;

export type Bot = { token: string; guild: string; role: string | null };

/** Null until the owner has added the bot. The role is separate, so joining works without it. */
export function botConfig(guild: string): Bot | null {
  const token = process.env["DISCORD_BOT_TOKEN"];
  if (!token) return null;
  const role = snowflake.safeParse(process.env["DISCORD_VERIFIED_ROLE_ID"]);
  // The server's own ID is its @everyone role, which can be neither given nor taken.
  return { token, guild, role: role.success && role.data !== guild ? role.data : null };
}

type BotAnswer = { status: number; code: number | null; retryAfter: number | null; body: unknown };

/** Status 0 means Discord did not answer. */
async function botRequest(bot: Bot, method: "GET" | "PUT" | "DELETE", path: string, body?: object): Promise<BotAnswer> {
  try {
    const response = await fetch(`${API}/guilds/${bot.guild}${path}`, { method, signal: AbortSignal.timeout(8000),
      headers: { Authorization: `Bot ${bot.token}`, ...(body ? { "Content-Type": "application/json" } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}) });
    const answer: unknown = await response.json().catch(() => null);
    const problem = z.object({ code: z.number().optional(), retry_after: z.number().optional() }).safeParse(answer);
    return { status: response.status, body: answer, code: (problem.success && problem.data.code) || null,
      retryAfter: problem.success && problem.data.retry_after ? Math.ceil(problem.data.retry_after) : null };
  } catch {
    return { status: 0, code: null, retryAfter: null, body: null };
  }
}

const BANNED = 40007;
const SERVER_LIMIT = 30001;
const UNKNOWN_MEMBER = 10007;
const UNKNOWN_ROLE = 10011;

/** Sends no roles: a role given while joining would skip the server's own rules screen. */
export async function joinServer(bot: Bot, discordId: string, access: string): Promise<"joined" | "banned" | "server-limit" | "not-joined"> {
  const { status, code } = await botRequest(bot, "PUT", `/members/${discordId}`, { access_token: access });
  // 204: the account was already in the server.
  if (status === 201 || status === 204) return "joined";
  return code === BANNED ? "banned" : code === SERVER_LIMIT ? "server-limit" : "not-joined";
}

/** Why the configured role must not be given, or null. A role with permissions of its own is refused. */
async function roleProblem(bot: Bot): Promise<string | null> {
  const { status, body } = await botRequest(bot, "GET", "/roles");
  if (status === 429) return "rate_limited";
  if (status !== 200) return status === 401 || status === 403 ? "forbidden" : "unavailable";
  const roles = z.array(z.object({ id: z.string(), permissions: z.string(), managed: z.boolean() })).safeParse(body);
  if (!roles.success) return "unavailable";
  const role = roles.data.find((item) => item.id === bot.role);
  if (!role) return "role_missing";
  return role.permissions === "0" && !role.managed ? null : "role_unsafe";
}

type RoleChange = { discord_id: string; desired: boolean };

/**
 * Makes the role changes the database is waiting for: one account's, or a batch. Only the configured role is
 * touched, and a failure is recorded for a later try. Never throws: a role never decides a connection.
 */
export async function syncRoles(guild: string, account?: { userId: string; roles?: string[] }): Promise<number> {
  const bot = botConfig(guild);
  if (!bot?.role) return 0;
  try {
    if (account?.roles) await supabaseAdmin.rpc("discord_role_seen", { _user: account.userId, _present: account.roles.includes(bot.role) });
    const claimed: { data: RoleChange[] | null; error: unknown } = await supabaseAdmin.rpc("discord_role_claim", {
      _limit: ROLE_BATCH, ...(account ? { _user: account.userId } : {}) });
    if (claimed.error || !claimed.data?.length) return 0;
    const unsafe = claimed.data.some((change) => change.desired) ? await roleProblem(bot) : null;
    let done = 0;
    let limited: number | null = null;
    // One at a time: Discord limits role changes per server.
    for (const change of claimed.data) {
      let error: string | null = change.desired ? unsafe : null;
      let retry: number | null = null;
      if (!error && limited !== null) [error, retry] = ["rate_limited", limited];
      if (!error) {
        const answer = await botRequest(bot, change.desired ? "PUT" : "DELETE", `/members/${change.discord_id}/roles/${bot.role}`);
        const gone = answer.status === 404 && (answer.code === UNKNOWN_MEMBER || answer.code === UNKNOWN_ROLE);
        if (answer.status === 429) {
          [error, retry] = ["rate_limited", answer.retryAfter];
          limited = answer.retryAfter ?? 60;
        } else if (answer.status !== 204 && !(gone && !change.desired)) {
          error = answer.status === 401 || answer.status === 403 ? "forbidden" : gone ? "not_found" : "unavailable";
        }
      }
      await supabaseAdmin.rpc("discord_role_settle", { _discord: change.discord_id, _desired: change.desired, _error: error, _retry_seconds: retry } as never);
      if (!error) done += 1;
    }
    return done;
  } catch {
    return 0;
  }
}
