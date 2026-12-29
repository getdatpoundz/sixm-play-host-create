import { z } from "zod";

/** What every connection needs. Connections made before automatic joining have only these. */
export const DISCORD_SCOPES = "identify guilds.members.read";
/** Added only when the SIXM bot can use it: Discord refuses this permission for an app without a bot. */
export const DISCORD_JOIN_SCOPE = "guilds.join";
export const DISCORD_CALLBACK = "/api/public/discord/callback";
export const snowflake = z.string().regex(/^[0-9]{17,20}$/);
export const discordReturn = z.enum(["/account", "/tester", "/welcome"]);
export type DiscordReturn = z.infer<typeof discordReturn>;
/** "connect" only links the account; "join" also asks to be added to the SIXM server. */
export const discordStart = z.object({ returnPath: discordReturn, mode: z.enum(["connect", "join"]) }).strict();
export type DiscordStart = z.infer<typeof discordStart>;
/** "unavailable": the role is not set up yet. "verified" only after Discord confirmed it. */
export type DiscordRole = "unavailable" | "none" | "pending" | "verified";
/** joins: the site can add a member to the server. Without it the member uses the invite link. */
export type DiscordState = { configured: boolean; joins: boolean; linked: boolean; name: string | null; member: boolean; role: DiscordRole; checkedAt: string | null };

/** How a trip to Discord ended. Fixed codes, so the address can never put its own text on the page. */
export const DISCORD_OUTCOMES = ["connected", "unchanged", "cancelled", "failed", "already-linked", "rules", "banned", "server-limit", "not-joined", "unverified"] as const;
export type DiscordOutcome = (typeof DISCORD_OUTCOMES)[number];
export function discordOutcome(value: unknown): DiscordOutcome | null {
  return DISCORD_OUTCOMES.find((outcome) => outcome === value) ?? null;
}
export const discordTokens = z.object({
  access_token: z.string().min(1).max(4096),
  refresh_token: z.string().min(1).max(4096),
  expires_in: z.number().int().positive(),
  token_type: z.string().refine((s) => s.toLowerCase() === "bearer"),
  // Renewing an older connection returns its original permissions, so only the basic ones are required.
  scope: z.string().refine((s) => DISCORD_SCOPES.split(" ").every((scope) => s.split(" ").includes(scope))),
});
export const storedTokens = z.object({ access: z.string(), refresh: z.string(), expires: z.number() });
export type StoredTokens = z.infer<typeof storedTokens>;

/** Only the canonical site and this project's exact previews may receive OAuth callbacks. */
export function discordOrigin(url: string): string | null {
  const origin = new URL(url).origin;
  return ["https://joinsixm.com", "https://id-preview--317d45da-dd15-4503-8dd5-c21a77aeb4cf.lovable.app",
    "https://id-preview-6--317d45da-dd15-4503-8dd5-c21a77aeb4cf.lovable.app"].includes(origin) ? origin : null;
}

export function authorizationUrl(clientId: string, redirectUri: string, state: string, challenge: string, join: boolean): string {
  const url = new URL("https://discord.com/oauth2/authorize");
  url.search = new URLSearchParams({ client_id: clientId, redirect_uri: redirectUri, response_type: "code", scope: join ? `${DISCORD_SCOPES} ${DISCORD_JOIN_SCOPE}` : DISCORD_SCOPES,
    state, code_challenge: challenge, code_challenge_method: "S256", prompt: "consent" }).toString();
  return url.toString();
}
