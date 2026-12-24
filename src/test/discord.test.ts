// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

import { authorizationUrl, discordOrigin, membershipFresh } from "@/lib/discord";
import { decrypt, digest, encrypt, pkceChallenge } from "@/lib/discord-crypto.server";

const mocks = vi.hoisted(() => ({ rpc: vi.fn(), cookie: vi.fn(), setCookie: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { rpc: mocks.rpc } }));
vi.mock("@tanstack/react-start/server", () => ({ getCookie: mocks.cookie, setCookie: mocks.setCookie, setResponseHeader: vi.fn(), getRequest: vi.fn() }));
import { approveQualifiedBeta, discordCallback, recheckInvitedMembers, verifyDiscordMember } from "@/lib/discord.server";

beforeEach(() => {
  vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); mocks.rpc.mockReset(); mocks.cookie.mockReset();
  for (const name of ["DISCORD_CLIENT_ID", "DISCORD_CLIENT_SECRET", "DISCORD_GUILD_ID", "DISCORD_TOKEN_ENCRYPTION_KEY"]) vi.stubEnv(name, "");
});

describe("Discord consent and encryption", () => {
  it("requests only identity and the consenting member's server membership with PKCE", () => {
    const url = new URL(authorizationUrl("999999999999999999", "https://joinsixm.com/api/public/discord/callback", "fixture-state", "fixture-challenge"));
    expect(url.origin).toBe("https://discord.com");
    expect(url.searchParams.get("scope")).toBe("identify guilds.members.read");
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(url.searchParams.get("state")).toBe("fixture-state");
  });
  it("rejects arbitrary callback origins", () => {
    expect(discordOrigin("https://joinsixm.com/tester")).toBe("https://joinsixm.com");
    expect(discordOrigin("https://joinsixm.com.attacker.example/tester")).toBeNull();
    expect(discordOrigin("http://joinsixm.com/tester")).toBeNull();
  });
  it("keeps tokens encrypted and binds ciphertext to its owning SIXM account", async () => {
    const key = "fixture-only".repeat(6);
    const cipher = await encrypt("fixture-tokens", "tokens:account-a", key);
    expect(cipher).not.toContain("fixture-tokens");
    expect(await decrypt(cipher, "tokens:account-a", key)).toBe("fixture-tokens");
    await expect(decrypt(cipher, "tokens:account-b", key)).rejects.toThrow();
    await expect(decrypt(cipher.slice(0, -5) + "aaaaa", "tokens:account-a", key)).rejects.toThrow();
  });
  it("uses the standard S256 PKCE transform", async () => {
    expect(await pkceChallenge("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk")).toBe("E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM");
  });
});

describe("Discord eligibility", () => {
  const now = Date.parse("2026-12-24T12:00:00Z");
  it("requires confirmed membership checked within 24 hours", () => {
    expect(membershipFresh(true, "2026-12-24T11:00:00Z", now)).toBe(true);
    expect(membershipFresh(false, "2026-12-24T11:00:00Z", now)).toBe(false);
    expect(membershipFresh(true, "2026-12-23T12:00:00Z", now)).toBe(false);
    expect(membershipFresh(true, null, now)).toBe(false);
    expect(membershipFresh(true, "2026-12-25T12:00:00Z", now)).toBe(false);
  });
  it("accepts a completed member record and rejects outstanding membership screening", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(Response.json({ roles: [], pending: false })).mockResolvedValueOnce(Response.json({ roles: [], pending: true })));
    expect(await verifyDiscordMember("fixture-only-access", "999999999999999999")).toBe(true);
    expect(await verifyDiscordMember("fixture-only-access", "999999999999999999")).toBe(false);
  });
  it("treats absence as false but never mistakes provider failure for successful verification", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(new Response(null, { status: 404 })).mockResolvedValueOnce(new Response(null, { status: 503 })));
    expect(await verifyDiscordMember("fixture-only-access", "999999999999999999")).toBe(false);
    await expect(verifyDiscordMember("fixture-only-access", "999999999999999999")).rejects.toThrow();
  });
  it("never grants beta when Discord is not configured", async () => {
    const result = await approveQualifiedBeta("00000000-0000-4000-8000-000000000001", "00000000-0000-4000-8000-000000000002");
    expect(result.ok).toBe(false);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
});

describe("Discord callback negative checks", () => {
  it("rejects missing state before any database or provider request", async () => {
    expect((await discordCallback(new Request("https://joinsixm.com/api/public/discord/callback"))).status).toBe(400);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("rejects a callback without the browser binding cookie", async () => {
    expect((await discordCallback(new Request(`https://joinsixm.com/api/public/discord/callback?state=${"a".repeat(64)}&code=fixture-code`))).status).toBe(400);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("rejects an expired or replayed state", async () => {
    mocks.cookie.mockReturnValue("b".repeat(64));
    mocks.rpc.mockResolvedValue({ data: null, error: null });
    const state = "a".repeat(64);
    const response = await discordCallback(new Request(`https://joinsixm.com/api/public/discord/callback?state=${state}&code=fixture-code`));
    expect(response.status).toBe(400);
    expect(mocks.rpc).toHaveBeenCalledWith("discord_oauth_take", { _state: await digest(state), _browser: await digest("b".repeat(64)) });
  });
});

describe("Fresh admin eligibility checks", () => {
  async function setup(valid: number) {
    const encryption = "fixture-only".repeat(6);
    vi.stubEnv("DISCORD_CLIENT_ID", "999999999999999999");
    vi.stubEnv("DISCORD_CLIENT_SECRET", "fixture-only-client-secret");
    vi.stubEnv("DISCORD_GUILD_ID", "999999999999999999");
    vi.stubEnv("DISCORD_TOKEN_ENCRYPTION_KEY", encryption);
    const rows: { user_id: string; guild_id: string; tokens_cipher: string }[] = [];
    for (let i = 0; i <= valid; i += 1) {
      const user_id = `00000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`;
      rows.push({ user_id, guild_id: "999999999999999999", tokens_cipher: await encrypt(JSON.stringify({
        access: "fixture-only-access", refresh: "fixture-only-refresh", expires: i === 0 ? 0 : Date.now() + 3600000,
      }), `tokens:${user_id}`, encryption) });
    }
    let listed = false;
    mocks.rpc.mockImplementation(async (name: string) => {
      if (name === "discord_beta_candidates") {
        const data = listed ? [] : rows;
        listed = true;
        return { data, error: null };
      }
      return { data: true, error: null };
    });
    const fetchMock = vi.fn().mockResolvedValueOnce(new Response(null, { status: 400 }));
    for (let i = 0; i < valid; i += 1) fetchMock.mockResolvedValueOnce(Response.json({ roles: [], pending: false }));
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
  }
  it("skips a revoked connection when five other invitees can be freshly verified", async () => {
    const fetchMock = await setup(5);
    const result = await approveQualifiedBeta("00000000-0000-4000-8000-000000000010", "00000000-0000-4000-8000-000000000011");
    expect(result.ok).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(6);
    expect(mocks.rpc.mock.calls.some(([name]) => name === "discord_beta_approve")).toBe(true);
  });
  it("never counts a failed check toward the required five", async () => {
    await setup(4);
    const result = await approveQualifiedBeta("00000000-0000-4000-8000-000000000010", "00000000-0000-4000-8000-000000000011");
    expect(result.ok).toBe(false);
    expect(mocks.rpc.mock.calls.some(([name]) => name === "discord_beta_approve")).toBe(false);
  });
});

describe("Automatic re-check of invites collected over several days", () => {
  const inviter = "00000000-0000-4000-8000-000000000020";
  const guild = "999999999999999999";
  async function setup(count: number) {
    const encryption = "fixture-only".repeat(6);
    vi.stubEnv("DISCORD_CLIENT_ID", guild);
    vi.stubEnv("DISCORD_CLIENT_SECRET", "fixture-only-client-secret");
    vi.stubEnv("DISCORD_GUILD_ID", guild);
    vi.stubEnv("DISCORD_TOKEN_ENCRYPTION_KEY", encryption);
    const rows: { user_id: string; guild_id: string; tokens_cipher: string }[] = [];
    for (let i = 0; i < count; i += 1) {
      const user_id = `00000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`;
      rows.push({ user_id, guild_id: guild, tokens_cipher: await encrypt(JSON.stringify({
        access: `fixture-only-access-${i}`, refresh: "fixture-only-refresh", expires: Date.now() + 3600000,
      }), `tokens:${user_id}`, encryption) });
    }
    mocks.rpc.mockImplementation(async (name: string) => (name === "discord_invite_recheck_claim" ? { data: rows, error: null } : { data: true, error: null }));
    return rows;
  }
  const saved = () => mocks.rpc.mock.calls.filter(([name]) => name === "discord_link_check").map(([, args]) => args as { _user: string; _member: boolean });

  it("does nothing without Discord configuration", async () => {
    vi.stubGlobal("fetch", vi.fn());
    await recheckInvitedMembers(inviter);
    expect(mocks.rpc).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });
  it("makes no Discord request when the database claims nothing (fewer than five possible or cooldown)", async () => {
    await setup(0);
    vi.stubGlobal("fetch", vi.fn());
    await recheckInvitedMembers(inviter);
    expect(mocks.rpc).toHaveBeenCalledWith("discord_invite_recheck_claim", { _user: inviter });
    expect(fetch).not.toHaveBeenCalled();
  });
  it("records each claimed invitee that is still a member", async () => {
    const rows = await setup(4);
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async () => Response.json({ roles: [], pending: false })));
    await recheckInvitedMembers(inviter);
    expect(fetch).toHaveBeenCalledTimes(4);
    expect(saved().map((call) => call._user).sort()).toEqual(rows.map((row) => row.user_id));
    expect(saved().every((call) => call._member)).toBe(true);
  });
  it("writes nothing for a temporary Discord failure, records a departure as not a member, and still checks the rest", async () => {
    await setup(5);
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async (_url: string, init: { headers: { Authorization: string } }) => {
      if (init.headers.Authorization.endsWith("-0")) return new Response(null, { status: 503 });
      if (init.headers.Authorization.endsWith("-1")) return new Response(null, { status: 404 });
      return Response.json({ roles: [], pending: false });
    }));
    await expect(recheckInvitedMembers(inviter)).resolves.toBeUndefined();
    const calls = saved();
    expect(calls).toHaveLength(4);
    expect(calls.some((call) => call._user.endsWith("000000000001"))).toBe(false);
    expect(calls.find((call) => call._user.endsWith("000000000002"))?._member).toBe(false);
    expect(calls.filter((call) => call._member)).toHaveLength(3);
  });
  it("never checks more than six invitees in one batch", async () => {
    await setup(9);
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async () => Response.json({ roles: [], pending: false })));
    await recheckInvitedMembers(inviter);
    expect(fetch).toHaveBeenCalledTimes(6);
  });
});
