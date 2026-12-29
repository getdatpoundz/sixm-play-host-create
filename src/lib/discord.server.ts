import { getCookie, getRequest, setCookie, setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";

import { supabaseAdmin } from "@/integrations/supabase/client.server";

import { authorizationUrl, DISCORD_CALLBACK, DISCORD_JOIN_SCOPE, discordOrigin, discordReturn, discordTokens, snowflake, storedTokens,
  type DiscordOutcome, type DiscordStart, type DiscordState, type StoredTokens } from "./discord";
import { botConfig, joinServer, syncRoles } from "./discord-bot.server";
import { decrypt, digest, encrypt, pkceChallenge, randomOpaque } from "./discord-crypto.server";
import type { Caller } from "./marketplace.server";

const unavailable = "Discord could not be verified. Try again; no access was granted.";
const fail = (error: string) => ({ ok: false as const, error });
const API = "https://discord.com/api/v10";

function config() {
  const clientId = process.env["DISCORD_CLIENT_ID"];
  const secret = process.env["DISCORD_CLIENT_SECRET"];
  const guild = process.env["DISCORD_GUILD_ID"];
  const encryption = process.env["DISCORD_TOKEN_ENCRYPTION_KEY"];
  if (!snowflake.safeParse(clientId).success || !secret || !snowflake.safeParse(guild).success || !encryption || encryption.length < 64) return null;
  return { clientId: clientId!, secret, guild: guild!, encryption };
}

async function configured() {
  const c = config();
  if (!c) return null;
  const { data, error } = await supabaseAdmin.rpc("discord_configure", { _guild: c.guild });
  return !error && data ? c : null;
}

export async function getDiscordState(caller: Caller): Promise<DiscordState> {
  setResponseHeader("Cache-Control", "no-store");
  const c = config();
  const { data, error } = await supabaseAdmin.from("discord_links").select("guild_id,member,checked_at,discord_name").eq("user_id", caller.userId).maybeSingle();
  if (error) throw new Error("Could not load your Discord connection.");
  const member = Boolean(c && data?.guild_id === c.guild && data.member);
  const bot = c ? botConfig(c.guild) : null;
  let role: DiscordState["role"] = bot?.role ? "none" : "unavailable";
  if (bot?.role && member) {
    const state = await supabaseAdmin.rpc("discord_role_state", { _user: caller.userId });
    // Unlocked only on a clear answer; a failed read is shown as still waiting.
    role = !state.error && state.data === "verified" ? "verified" : "pending";
  }
  return { configured: Boolean(c), joins: Boolean(bot), linked: Boolean(data), name: data?.discord_name ?? null, member, role, checkedAt: data?.checked_at ?? null };
}

const cookieOptions = { httpOnly: true, secure: true, sameSite: "lax" as const, path: DISCORD_CALLBACK, maxAge: 600 };
const cookieName = (state: string) => `sixm-discord-${state.slice(0, 16)}`;

export async function startDiscord(caller: Caller, { returnPath, mode }: DiscordStart) {
  setResponseHeader("Cache-Control", "no-store");
  const c = await configured();
  if (!c) return fail("Discord linking is not configured yet.");
  const origin = discordOrigin(getRequest().url);
  if (!origin) return fail("Open joinsixm.com in its own browser tab to connect Discord after publishing.");
  const user = await supabaseAdmin.auth.admin.getUserById(caller.userId);
  if (user.error || !user.data.user) return fail("Your SIXM account could not be verified. Sign in again.");
  const state = randomOpaque();
  const browser = randomOpaque();
  const verifier = randomOpaque();
  const redirectUri = `${origin}${DISCORD_CALLBACK}`;
  await supabaseAdmin.rpc("discord_oauth_cleanup");
  const saved = await supabaseAdmin.from("discord_oauth_states").insert({ state_hash: await digest(state), browser_hash: await digest(browser),
    user_id: caller.userId, verifier_cipher: await encrypt(verifier, `oauth:${caller.userId}`, c.encryption), redirect_uri: redirectUri, return_path: returnPath });
  if (saved.error) return fail("Discord linking could not start. Try again.");
  setCookie(cookieName(state), browser, cookieOptions);
  return { ok: true as const, url: authorizationUrl(c.clientId, redirectUri, state, await pkceChallenge(verifier), mode === "join" && Boolean(botConfig(c.guild))) };
}

/** Discord says the member withdrew consent or the connection ended. Any other failure is temporary. */
class ConsentEnded extends Error {}
/** Discord refused the access token, which a member can cause by removing SIXM in Discord. */
class TokenRejected extends Error {}

async function tokenRequest(c: NonNullable<ReturnType<typeof config>>, values: Record<string, string>): Promise<StoredTokens & { canJoin: boolean }> {
  const response = await fetch("https://discord.com/api/oauth2/token", { method: "POST", signal: AbortSignal.timeout(8000),
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: c.clientId, client_secret: c.secret, ...values }) });
  if (!response.ok) {
    const problem: unknown = await response.json().catch(() => null);
    if (z.object({ error: z.literal("invalid_grant") }).safeParse(problem).success) throw new ConsentEnded();
    throw new Error(unavailable);
  }
  const parsed = discordTokens.parse(await response.json());
  return { access: parsed.access_token, refresh: parsed.refresh_token, expires: Date.now() + parsed.expires_in * 1000, canJoin: parsed.scope.split(" ").includes(DISCORD_JOIN_SCOPE) };
}

const sealed = (tokens: StoredTokens, userId: string, key: string) =>
  encrypt(JSON.stringify({ access: tokens.access, refresh: tokens.refresh, expires: tokens.expires }), `tokens:${userId}`, key);

const discordUser = z.object({ id: snowflake, username: z.string().min(1).max(100).optional().catch(undefined) });

/** "rules": in the server, but its rules are not accepted yet. Only "member" ever counts. */
export type Membership = { state: "member" | "rules" | "absent"; roles: string[]; user?: DiscordUser };
type DiscordUser = { id: string; name: string };

/** Missing membership is distinct from an API failure. Membership screening must also be complete. */
export async function verifyDiscordMember(access: string, guild: string): Promise<Membership> {
  const response = await fetch(`${API}/users/@me/guilds/${guild}/member`, { signal: AbortSignal.timeout(8000), headers: { Authorization: `Bearer ${access}` } });
  if (response.status === 404) { await response.body?.cancel(); return { state: "absent", roles: [] }; }
  if (response.status === 401) { await response.body?.cancel(); throw new TokenRejected(unavailable); }
  if (!response.ok) { await response.body?.cancel(); throw new Error(unavailable); }
  const member = z.object({ user: discordUser.optional(), roles: z.array(z.string()), pending: z.boolean().optional() }).parse(await response.json());
  return { state: member.pending === true ? "rules" : "member", roles: member.roles, ...(member.user?.username ? { user: { id: member.user.id, name: member.user.username } } : {}) };
}

async function identity(access: string) {
  const response = await fetch(`${API}/users/@me`, { signal: AbortSignal.timeout(8000), headers: { Authorization: `Bearer ${access}` } });
  if (!response.ok) { await response.body?.cancel(); throw new Error(unavailable); }
  return discordUser.parse(await response.json());
}

/** Lets members see which Discord account they used. Display only, so a failure changes nothing else. */
async function rememberName(userId: string, user: { id: string; name?: string | undefined } | undefined): Promise<void> {
  if (user?.name) await supabaseAdmin.from("discord_links").update({ discord_name: user.name }).eq("user_id", userId).eq("discord_id", user.id);
}

const callbackQuery = z.object({ state: z.string().regex(/^[0-9a-f]{64}$/), code: z.string().min(1).max(2048).optional(), error: z.string().max(128).optional() });
const takenState = z.object({ user_id: z.string().uuid(), verifier_cipher: z.string(), redirect_uri: z.string().url(), return_path: discordReturn });

export async function discordCallback(request: Request): Promise<Response> {
  const origin = discordOrigin(request.url);
  const query = callbackQuery.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!origin || !query.success) return new Response("Invalid Discord verification.", { status: 400, headers: { "Cache-Control": "no-store" } });
  const browser = getCookie(cookieName(query.data.state));
  if (!browser || !/^[0-9a-f]{64}$/.test(browser)) return new Response("Discord verification expired. Return to SIXM and try again.", { status: 400, headers: { "Cache-Control": "no-store" } });
  setCookie(cookieName(query.data.state), "", { ...cookieOptions, maxAge: 0 });
  const taken = await supabaseAdmin.rpc("discord_oauth_take", { _state: await digest(query.data.state), _browser: await digest(browser) });
  const state = takenState.safeParse(taken.data);
  if (taken.error || !state.success || state.data.redirect_uri !== `${origin}${DISCORD_CALLBACK}`) return new Response("Invalid Discord verification.", { status: 400, headers: { "Cache-Control": "no-store" } });
  let outcome: DiscordOutcome = "failed";
  try {
    const c = await configured();
    if (c && query.data.code && !query.data.error) {
      const verifier = await decrypt(state.data.verifier_cipher, `oauth:${state.data.user_id}`, c.encryption);
      const tokens = await tokenRequest(c, { grant_type: "authorization_code", code: query.data.code, redirect_uri: state.data.redirect_uri, code_verifier: verifier });
      outcome = await connect(state.data.user_id, tokens, c);
    } else if (query.data.error) outcome = "cancelled";
  } catch { /* Never log provider bodies, codes, identities or tokens. */ }
  return new Response(null, { status: 303, headers: { Location: `${origin}${state.data.return_path}?discord=${outcome}`, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
}

/**
 * Links the consenting account, joins the server when the member asked for that and is not there yet, and verifies the result.
 * Another Discord account replaces the current one in a single write, so a failed change leaves it standing.
 */
async function connect(userId: string, tokens: StoredTokens & { canJoin: boolean }, c: NonNullable<ReturnType<typeof config>>): Promise<DiscordOutcome> {
  const { id: discordId, username } = await identity(tokens.access);
  const current = await supabaseAdmin.from("discord_links").select("discord_id,tokens_cipher,member").eq("user_id", userId).maybeSingle();
  if (current.error) return "failed";
  const previous = current.data;
  let membership = await verifyDiscordMember(tokens.access, c.guild);
  const cipher = await sealed(tokens, userId, c.encryption);
  const save = (member: boolean) => supabaseAdmin.rpc("discord_link_save", { _user: userId, _discord: discordId, _guild: c.guild, _cipher: cipher, _member: member });
  // Saved before joining, so a Discord account that belongs to another SIXM account is never added.
  const saved = await save(membership.state === "member");
  if (saved.error || saved.data !== "saved") {
    if (saved.data === "already_linked") return "already-linked";
    if (!(await identityInUse(discordId))) await revoke(c, tokens.access);
    return "failed";
  }
  await rememberName(userId, { id: discordId, name: username });
  if (previous && previous.discord_id !== discordId && !(await identityInUse(previous.discord_id))) await revokeStored(c, userId, previous.tokens_cipher);
  let outcome: DiscordOutcome = previous?.discord_id === discordId && previous.member && membership.state === "member" ? "unchanged" : "connected";
  const bot = botConfig(c.guild);
  if (membership.state === "absent" && bot && tokens.canJoin) {
    const joined = await joinServer(bot, discordId, tokens.access);
    if (joined === "joined") {
      try {
        membership = await verifyDiscordMember(tokens.access, c.guild);
        if (membership.state === "absent" || (membership.state === "member" && (await save(true)).data !== "saved")) outcome = "unverified";
      } catch { outcome = "unverified"; }
    } else outcome = joined;
  }
  if (membership.state === "rules") outcome = "rules";
  await syncRoles(c.guild, { userId, ...(membership.state === "member" ? { roles: membership.roles } : {}) });
  return outcome;
}

/**
 * Revoking one token ends every token of that Discord account's authorization, so a refused attempt must
 * never revoke while a connection still rests on it. When in doubt, the unused token simply expires.
 */
async function identityInUse(discordId: string): Promise<boolean> {
  const { data, error } = await supabaseAdmin.from("discord_links").select("user_id").eq("discord_id", discordId).limit(1);
  return error ? true : data.length > 0;
}

async function revoke(c: NonNullable<ReturnType<typeof config>>, token: string): Promise<void> {
  try {
    const response = await fetch("https://discord.com/api/oauth2/token/revoke", { method: "POST", signal: AbortSignal.timeout(8000),
      headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: c.clientId, client_secret: c.secret, token }) });
    await response.body?.cancel();
  } catch { /* Local unlink remains effective even if Discord is unavailable. */ }
}

async function revokeStored(c: NonNullable<ReturnType<typeof config>>, userId: string, cipher: string): Promise<void> {
  try { await revoke(c, storedTokens.parse(JSON.parse(await decrypt(cipher, `tokens:${userId}`, c.encryption))).access); } catch { /* No credentials in logs. */ }
}

type LinkResult = Membership["state"] | "ended";

/** A confirmed answer is written; a temporary failure throws and leaves the last verified result standing. */
async function checkLink(userId: string, row: { guild_id: string; tokens_cipher: string }, c: NonNullable<ReturnType<typeof config>>): Promise<LinkResult> {
  if (row.guild_id !== c.guild) throw new Error(unavailable);
  let previous = row.tokens_cipher;
  let tokens: StoredTokens = storedTokens.parse(JSON.parse(await decrypt(previous, `tokens:${userId}`, c.encryption)));
  const record = async (cipher: string, member: boolean) => {
    const result = await supabaseAdmin.rpc("discord_link_check", { _user: userId, _previous: previous, _cipher: cipher, _member: member });
    if (result.error || !result.data) throw new Error(unavailable);
  };
  // Saved at once: a later failure must not lose the only refresh token that still works.
  const refresh = async () => {
    tokens = await tokenRequest(c, { grant_type: "refresh_token", refresh_token: tokens.refresh });
    const cipher = await sealed(tokens, userId, c.encryption);
    const saved = await supabaseAdmin.from("discord_links").update({ tokens_cipher: cipher }).eq("user_id", userId).eq("tokens_cipher", previous).select("user_id");
    if (saved.error || saved.data.length !== 1) throw new Error(unavailable);
    previous = cipher;
  };
  try {
    const stale = tokens.expires < Date.now() + 60_000;
    if (stale) await refresh();
    let membership: Membership;
    try {
      membership = await verifyDiscordMember(tokens.access, c.guild);
    } catch (error) {
      if (stale || !(error instanceof TokenRejected)) throw error;
      await refresh();
      membership = await verifyDiscordMember(tokens.access, c.guild);
    }
    await record(previous, membership.state === "member");
    await rememberName(userId, membership.user);
    await syncRoles(c.guild, { userId, ...(membership.state === "member" ? { roles: membership.roles } : {}) });
    return membership.state;
  } catch (error) {
    if (!(error instanceof ConsentEnded)) throw error;
    // Membership can no longer be verified, so it stops counting until the member reconnects.
    await record(previous, false);
    await syncRoles(c.guild, { userId });
    return "ended";
  }
}

export async function checkDiscord(caller: Caller) {
  setResponseHeader("Cache-Control", "no-store");
  try {
    const c = await configured();
    if (!c) return fail("Discord linking is not configured yet.");
    const row = await supabaseAdmin.from("discord_links").select("guild_id,tokens_cipher").eq("user_id", caller.userId).maybeSingle();
    if (row.error || !row.data) return fail("Connect Discord first.");
    const result = await checkLink(caller.userId, row.data, c);
    if (result === "ended") return fail("SIXM no longer has access to your Discord. Press Change Discord account to connect it again.");
    if (result === "rules") return fail("You’re in the server. Accept its rules in Discord, then check again.");
    if (result === "absent") return fail("We can’t see you in the SIXM server yet. Join it, accept the server rules and check again.");
    return { ok: true as const };
  } catch { return fail("Discord could not be checked. Try again in a moment."); }
}

export async function disconnectDiscord(caller: Caller) {
  setResponseHeader("Cache-Control", "no-store");
  const row = await supabaseAdmin.from("discord_links").select("tokens_cipher").eq("user_id", caller.userId).maybeSingle();
  if (row.error) return fail("Could not disconnect Discord. Try again.");
  const removed = await supabaseAdmin.from("discord_links").delete().eq("user_id", caller.userId);
  if (removed.error) return fail("Could not disconnect Discord. Try again.");
  const c = config();
  if (c && row.data) await revokeStored(c, caller.userId, row.data.tokens_cipher);
  // The role is taken back now, or by the hourly check when Discord does not answer.
  if (c) await syncRoles(c.guild, { userId: caller.userId });
  return { ok: true as const };
}

type ClaimedLink = { user_id: string; guild_id: string; tokens_cipher: string };

/**
 * Opening the beta page refreshes a small claimed batch of the inviter's older verified referrals.
 * They count without it; a temporary failure writes nothing, a confirmed departure stops the credit.
 */
export async function recheckInvitedMembers(inviterId: string): Promise<void> {
  try {
    const c = config();
    if (!c) return;
    const rows: { data: ClaimedLink[] | null; error: unknown } = await supabaseAdmin.rpc("discord_invite_recheck_claim", { _user: inviterId });
    if (rows.error || !rows.data?.length) return;
    await Promise.allSettled(rows.data.slice(0, 6).map((row) => checkLink(row.user_id, row, c)));
  } catch { /* Never log provider bodies, identities or tokens; tickets simply stay as they were. */ }
}

const DRAW_BATCH = 10;

/**
 * One batch of the checks a draw needs, called after the admin role check. The database refuses a draw
 * until every older referral was tried. Without an answer from Discord the last verified result stands.
 */
export async function recheckForDraw(adminId: string) {
  const c = await configured();
  if (!c) return fail("Discord verification is not configured, so the draw cannot be prepared.");
  const rows: { data: ClaimedLink[] | null; error: unknown } = await supabaseAdmin.rpc("beta_draw_recheck_claim", { _admin: adminId, _limit: DRAW_BATCH });
  if (rows.error || !rows.data) return fail("The referral checks could not start. Try again.");
  const results = await Promise.allSettled(rows.data.map((row) => checkLink(row.user_id, row, c)));
  return { ok: true as const, checked: results.length, unanswered: results.filter((result) => result.status === "rejected").length };
}

const SYNC_BATCH = 10;

/** The hourly check: a few older memberships, then role changes Discord has not confirmed. Counts only, never identities. */
export async function syncDiscord(): Promise<{ checked: number; unanswered: number; roles: number }> {
  const c = await configured();
  if (!c) return { checked: 0, unanswered: 0, roles: 0 };
  const rows: { data: ClaimedLink[] | null; error: unknown } = await supabaseAdmin.rpc("discord_sync_claim", { _limit: SYNC_BATCH });
  if (rows.error || !rows.data) throw new Error("Discord memberships could not be read.");
  const results = await Promise.allSettled(rows.data.map((row) => checkLink(row.user_id, row, c)));
  return { checked: results.length, unanswered: results.filter((result) => result.status === "rejected").length, roles: await syncRoles(c.guild) };
}
