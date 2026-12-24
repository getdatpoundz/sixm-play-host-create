import { z } from "zod";

export const DISCORD_SCOPES = "identify guilds.members.read";
export const DISCORD_CALLBACK = "/api/public/discord/callback";
export const DISCORD_FRESH_MS = 24 * 60 * 60 * 1000;
export const snowflake = z.string().regex(/^[0-9]{17,20}$/);
export const discordReturn = z.enum(["/account", "/tester"]);
export type DiscordReturn = z.infer<typeof discordReturn>;
export type DiscordState = { configured: boolean; linked: boolean; member: boolean; checkedAt: string | null };
export const discordTokens = z.object({
  access_token: z.string().min(1).max(4096),
  refresh_token: z.string().min(1).max(4096),
  expires_in: z.number().int().positive(),
  token_type: z.string().refine((s) => s.toLowerCase() === "bearer"),
  scope: z.string().refine((s) => DISCORD_SCOPES.split(" ").every((scope) => s.split(" ").includes(scope))),
});
export const storedTokens = z.object({ access: z.string(), refresh: z.string(), expires: z.number() });
export type StoredTokens = z.infer<typeof storedTokens>;

export function membershipFresh(member: boolean, checkedAt: string | null, now = Date.now()): boolean {
  if (!member || !checkedAt) return false;
  const checked = Date.parse(checkedAt);
  return Number.isFinite(checked) && checked <= now && checked > now - DISCORD_FRESH_MS;
}

/** Only the canonical site and this project's exact preview may receive OAuth callbacks. */
export function discordOrigin(url: string): string | null {
  const origin = new URL(url).origin;
  return ["https://joinsixm.com", "https://id-preview--317d45da-dd15-4503-8dd5-c21a77aeb4cf.lovable.app"].includes(origin) ? origin : null;
}

export function authorizationUrl(clientId: string, redirectUri: string, state: string, challenge: string): string {
  const url = new URL("https://discord.com/oauth2/authorize");
  url.search = new URLSearchParams({ client_id: clientId, redirect_uri: redirectUri, response_type: "code", scope: DISCORD_SCOPES,
    state, code_challenge: challenge, code_challenge_method: "S256", prompt: "consent" }).toString();
  return url.toString();
}