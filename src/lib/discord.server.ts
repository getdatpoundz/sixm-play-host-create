import { getCookie, getRequest, setCookie, setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";

import { supabaseAdmin } from "@/integrations/supabase/client.server";

import { authorizationUrl, DISCORD_CALLBACK, discordOrigin, discordTokens, membershipFresh, snowflake, storedTokens,
  type DiscordReturn, type DiscordState, type StoredTokens } from "./discord";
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
  const { data, error } = await supabaseAdmin.from("discord_links").select("guild_id,member,checked_at").eq("user_id", caller.userId).maybeSingle();
  if (error) throw new Error("Could not load your Discord connection.");
  return { configured: Boolean(c), linked: Boolean(data), member: Boolean(c && data?.guild_id === c.guild && membershipFresh(data.member, data.checked_at)),
    checkedAt: data?.checked_at ?? null };
}

const cookieOptions = { httpOnly: true, secure: true, sameSite: "lax" as const, path: DISCORD_CALLBACK, maxAge: 600 };
const cookieName = (state: string) => `sixm-discord-${state.slice(0, 16)}`;

export async function startDiscord(caller: Caller, returnPath: DiscordReturn) {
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
  return { ok: true as const, url: authorizationUrl(c.clientId, redirectUri, state, await pkceChallenge(verifier)) };
}

async function tokenRequest(c: NonNullable<ReturnType<typeof config>>, values: Record<string, string>): Promise<StoredTokens> {
  const response = await fetch("https://discord.com/api/oauth2/token", { method: "POST", signal: AbortSignal.timeout(8000),
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: c.clientId, client_secret: c.secret, ...values }) });
  if (!response.ok) { await response.body?.cancel(); throw new Error(unavailable); }
  const parsed = discordTokens.parse(await response.json());
  return { access: parsed.access_token, refresh: parsed.refresh_token, expires: Date.now() + parsed.expires_in * 1000 };
}

/** Missing membership is distinct from an API failure. Membership screening must also be complete. */
export async function verifyDiscordMember(access: string, guild: string): Promise<boolean> {
  const response = await fetch(`${API}/users/@me/guilds/${guild}/member`, { signal: AbortSignal.timeout(8000), headers: { Authorization: `Bearer ${access}` } });
  if (response.status === 404) { await response.body?.cancel(); return false; }
  if (!response.ok) { await response.body?.cancel(); throw new Error(unavailable); }
  const member = z.object({ user: z.object({ id: snowflake }).optional(), roles: z.array(z.string()), pending: z.boolean().optional() }).parse(await response.json());
  return member.pending !== true;
}

async function identity(access: string): Promise<string> {
  const response = await fetch(`${API}/users/@me`, { signal: AbortSignal.timeout(8000), headers: { Authorization: `Bearer ${access}` } });
  if (!response.ok) { await response.body?.cancel(); throw new Error(unavailable); }
  return z.object({ id: snowflake }).parse(await response.json()).id;
}

const callbackQuery = z.object({ state: z.string().regex(/^[0-9a-f]{64}$/), code: z.string().min(1).max(2048).optional(), error: z.string().max(128).optional() });
const takenState = z.object({ user_id: z.string().uuid(), verifier_cipher: z.string(), redirect_uri: z.string().url(), return_path: z.enum(["/account", "/tester"]) });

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
  let outcome = "failed";
  try {
    const c = await configured();
    if (c && query.data.code && !query.data.error) {
      const verifier = await decrypt(state.data.verifier_cipher, `oauth:${state.data.user_id}`, c.encryption);
      const tokens = await tokenRequest(c, { grant_type: "authorization_code", code: query.data.code, redirect_uri: state.data.redirect_uri, code_verifier: verifier });
      const discordId = await identity(tokens.access);
      const member = await verifyDiscordMember(tokens.access, c.guild);
      const cipher = await encrypt(JSON.stringify(tokens), `tokens:${state.data.user_id}`, c.encryption);
      const saved = await supabaseAdmin.rpc("discord_link_save", { _user: state.data.user_id, _discord: discordId, _guild: c.guild, _cipher: cipher, _member: member });
      outcome = !saved.error && saved.data === "saved" ? "connected" : saved.data === "already_linked" ? "already-linked" : "failed";
      if (outcome !== "connected") await revoke(c, tokens.access);
    } else if (query.data.error) outcome = "cancelled";
  } catch { /* Never log provider bodies, codes, identities or tokens. */ }
  return new Response(null, { status: 303, headers: { Location: `${origin}${state.data.return_path}?discord=${outcome}`, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
}

async function revoke(c: NonNullable<ReturnType<typeof config>>, token: string): Promise<void> {
  try {
    const response = await fetch("https://discord.com/api/oauth2/token/revoke", { method: "POST", signal: AbortSignal.timeout(8000),
      headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ client_id: c.clientId, client_secret: c.secret, token }) });
    await response.body?.cancel();
  } catch { /* Local unlink remains effective even if Discord is unavailable. */ }
}

async function checkLink(userId: string, row: { guild_id: string; tokens_cipher: string }, c: NonNullable<ReturnType<typeof config>>): Promise<boolean> {
  if (row.guild_id !== c.guild) throw new Error(unavailable);
  let tokens = storedTokens.parse(JSON.parse(await decrypt(row.tokens_cipher, `tokens:${userId}`, c.encryption)));
  if (tokens.expires < Date.now() + 60_000) tokens = await tokenRequest(c, { grant_type: "refresh_token", refresh_token: tokens.refresh });
  const member = await verifyDiscordMember(tokens.access, c.guild);
  const cipher = await encrypt(JSON.stringify(tokens), `tokens:${userId}`, c.encryption);
  const result = await supabaseAdmin.rpc("discord_link_check", { _user: userId, _previous: row.tokens_cipher, _cipher: cipher, _member: member });
  if (result.error || !result.data) throw new Error(unavailable);
  return member;
}

export async function checkDiscord(caller: Caller) {
  setResponseHeader("Cache-Control", "no-store");
  try {
    const c = await configured();
    if (!c) return fail("Discord linking is not configured yet.");
    const row = await supabaseAdmin.from("discord_links").select("guild_id,tokens_cipher").eq("user_id", caller.userId).maybeSingle();
    if (row.error || !row.data) return fail("Connect your Discord account first.");
    await checkLink(caller.userId, row.data, c);
    return { ok: true as const };
  } catch { return fail("Discord could not be checked. Try again or reconnect your account."); }
}

export async function disconnectDiscord(caller: Caller) {
  setResponseHeader("Cache-Control", "no-store");
  const row = await supabaseAdmin.from("discord_links").select("tokens_cipher").eq("user_id", caller.userId).maybeSingle();
  if (row.error) return fail("Could not disconnect Discord. Try again.");
  const removed = await supabaseAdmin.from("discord_links").delete().eq("user_id", caller.userId);
  if (removed.error) return fail("Could not disconnect Discord. Try again.");
  const c = config();
  if (c && row.data) {
    try { const tokens = storedTokens.parse(JSON.parse(await decrypt(row.data.tokens_cipher, `tokens:${caller.userId}`, c.encryption))); await revoke(c, tokens.access); } catch { /* No credentials in logs. */ }
  }
  return { ok: true as const };
}

/** Called only after the existing admin role check. The final database write also checks that role. */
export async function approveQualifiedBeta(userId: string, adminId: string) {
  try {
    const c = await configured();
    if (!c) return fail("Configure Discord before approving beta access.");
    const since = new Date().toISOString();
    let after: string | null = null;
    let qualified = 0;
    let failedCheck = false;
    for (let batch = 0; batch < 10 && qualified < 5; batch += 1) {
      const rows: { data: { user_id: string; guild_id: string; tokens_cipher: string }[] | null; error: unknown } =
        await supabaseAdmin.rpc("discord_beta_candidates", { _user: userId, ...(after ? { _after: after } : {}) });
      if (rows.error) return fail(unavailable);
      if (!rows.data?.length) break;
      for (const row of rows.data) {
        after = row.user_id;
        try {
          if (await checkLink(row.user_id, row, c)) qualified += 1;
        } catch {
          // A failed/revoked connection never counts, but must not block other valid invitees.
          failedCheck = true;
        }
        if (qualified >= 5) break;
      }
    }
    if (qualified < 5) return fail(failedCheck ? unavailable : "Five invited accounts must have confirmed email and current Discord membership before approval.");
    const result = await supabaseAdmin.rpc("discord_beta_approve", { _user: userId, _admin: adminId, _since: since });
    return !result.error && result.data ? { ok: true as const } : fail("Eligibility changed or there is no pending request. Check the account and try again.");
  } catch { return fail(unavailable); }
}

/**
 * Lets five invites collected over several days count: re-checks a small claimed batch of the
 * inviter's previously verified invitees whose last check is too old. The database decides whether
 * a batch is due (enough candidates, cooldowns, least recently tried first). A failed check writes
 * nothing, so it gives no credit and never blocks the others. Returns nothing about the invitees.
 */
export async function recheckInvitedMembers(inviterId: string): Promise<void> {
  try {
    const c = config();
    if (!c) return;
    const rows: { data: { user_id: string; guild_id: string; tokens_cipher: string }[] | null; error: unknown } =
      await supabaseAdmin.rpc("discord_invite_recheck_claim", { _user: inviterId });
    if (rows.error || !rows.data?.length) return;
    await Promise.allSettled(rows.data.slice(0, 6).map((row) => checkLink(row.user_id, row, c)));
  } catch { /* Never log provider bodies, identities or tokens; progress simply stays as it was. */ }
}
