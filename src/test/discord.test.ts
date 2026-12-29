// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

import { authorizationUrl, discordOrigin, discordOutcome } from "@/lib/discord";
import { decrypt, digest, encrypt, pkceChallenge } from "@/lib/discord-crypto.server";

const mocks = vi.hoisted(() => ({ rpc: vi.fn(), from: vi.fn(), cookie: vi.fn(), setCookie: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { rpc: mocks.rpc, from: mocks.from, auth: { admin: { getUserById: async () => ({ data: { user: { id: "u" } }, error: null }) } } } }));
vi.mock("@tanstack/react-start/server", () => ({ getCookie: mocks.cookie, setCookie: mocks.setCookie, setResponseHeader: vi.fn(), getRequest: () => ({ url: "https://joinsixm.com/welcome" }) }));
import { checkDiscord, disconnectDiscord, discordCallback, getDiscordState, startDiscord, recheckForDraw, recheckInvitedMembers, syncDiscord, verifyDiscordMember } from "@/lib/discord.server";
import type { Caller } from "@/lib/marketplace.server";

beforeEach(() => {
  vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); mocks.rpc.mockReset(); mocks.from.mockReset(); mocks.cookie.mockReset();
  for (const name of ["DISCORD_CLIENT_ID", "DISCORD_CLIENT_SECRET", "DISCORD_GUILD_ID", "DISCORD_TOKEN_ENCRYPTION_KEY", "DISCORD_BOT_TOKEN", "DISCORD_VERIFIED_ROLE_ID"]) vi.stubEnv(name, "");
});

describe("Discord consent and encryption", () => {
  it("requests only identity and the consenting member's server membership with PKCE", () => {
    const url = new URL(authorizationUrl("999999999999999999", "https://joinsixm.com/api/public/discord/callback", "fixture-state", "fixture-challenge", false));
    expect(url.origin).toBe("https://discord.com");
    expect(url.searchParams.get("scope")).toBe("identify guilds.members.read");
    expect(url.searchParams.get("code_challenge_method")).toBe("S256");
    expect(url.searchParams.get("state")).toBe("fixture-state");
  });
  it("adds joining the server only when the bot can use it", () => {
    const url = new URL(authorizationUrl("999999999999999999", "https://joinsixm.com/api/public/discord/callback", "s", "c", true));
    expect(url.searchParams.get("scope")).toBe("identify guilds.members.read guilds.join");
    expect(url.searchParams.get("prompt")).toBe("consent");
  });
  it("accepts only its own outcome codes from the address", () => {
    expect(discordOutcome("rules")).toBe("rules");
    expect(discordOutcome("<b>anything</b>")).toBeNull();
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
  it("accepts a completed member record and rejects outstanding membership screening", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(Response.json({ roles: [], pending: false })).mockResolvedValueOnce(Response.json({ roles: [], pending: true })));
    expect(await verifyDiscordMember("fixture-only-access", "999999999999999999")).toMatchObject({ state: "member" });
    expect(await verifyDiscordMember("fixture-only-access", "999999999999999999")).toMatchObject({ state: "rules" });
  });
  it("treats absence as false but never mistakes provider failure for successful verification", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(new Response(null, { status: 404 })).mockResolvedValueOnce(new Response(null, { status: 503 })));
    expect(await verifyDiscordMember("fixture-only-access", "999999999999999999")).toMatchObject({ state: "absent" });
    await expect(verifyDiscordMember("fixture-only-access", "999999999999999999")).rejects.toThrow();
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

describe("Re-checks of older referrals", () => {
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
    mocks.rpc.mockImplementation(async (name: string) => (name.endsWith("recheck_claim") ? { data: rows, error: null } : { data: true, error: null }));
    return rows;
  }
  const saved = () => mocks.rpc.mock.calls.filter(([name]) => name === "discord_link_check").map(([, args]) => args as { _user: string; _member: boolean });

  it("does nothing without Discord configuration", async () => {
    vi.stubGlobal("fetch", vi.fn());
    await recheckInvitedMembers(inviter);
    expect(mocks.rpc).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });
  it("makes no Discord request when the database claims nothing (nothing old or cooldown)", async () => {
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
  it("prepares a draw in one batch and reports what Discord did not answer, leaving those results alone", async () => {
    await setup(3);
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async (_url: string, init: { headers: { Authorization: string } }) =>
      init.headers.Authorization.endsWith("-0") ? new Response(null, { status: 503 }) : Response.json({ roles: [], pending: false })));
    expect(await recheckForDraw(inviter)).toEqual({ ok: true, checked: 3, unanswered: 1 });
    expect(mocks.rpc).toHaveBeenCalledWith("beta_draw_recheck_claim", { _admin: inviter, _limit: 10 });
    expect(saved()).toHaveLength(2);
  });
  it("does not prepare a draw without Discord configuration", async () => {
    expect((await recheckForDraw(inviter)).ok).toBe(false);
    expect(mocks.rpc).not.toHaveBeenCalled();
  });
  it("stops counting a member who withdrew consent, but not on a configuration or temporary error", async () => {
    const rows = await setup(2);
    for (const row of rows) row.tokens_cipher = await encrypt(JSON.stringify({ access: "a", refresh: row.user_id, expires: 0 }), `tokens:${row.user_id}`, "fixture-only".repeat(6));
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async (_url: string, init: { body: URLSearchParams }) =>
      init.body.get("refresh_token") === rows[0]!.user_id
        ? Response.json({ error: "invalid_grant" }, { status: 400 })
        : Response.json({ error: "invalid_client" }, { status: 401 })));
    expect(await recheckForDraw(inviter)).toEqual({ ok: true, checked: 2, unanswered: 1 });
    expect(saved()).toEqual([expect.objectContaining({ _user: rows[0]!.user_id, _member: false })]);
  });
});

describe("Connecting, leaving and returning", () => {
  const userId = "00000000-0000-4000-8000-000000000030";
  const caller = { userId } as Caller;
  const guild = "999999999999999999";
  const key = "fixture-only".repeat(6);
  const discordId = "888888888888888888";
  const tokens = { access_token: "new-access", refresh_token: "new-refresh", expires_in: 3600, token_type: "Bearer", scope: "identify guilds.members.read" };
  type Row = { user_id: string; discord_id: string; guild_id: string; tokens_cipher: string; member: boolean; discord_name?: string };
  let links: Row[];
  let discord: Record<"token" | "member" | "me", () => Response>;
  const requests = () => vi.mocked(fetch).mock.calls.map(([url]) => String(url));
  const revoked = () => requests().filter((url) => url.endsWith("/revoke")).length;
  const cipherFor = (user: string, expires = Date.now() + 3_600_000) => encrypt(JSON.stringify({ access: "old-access", refresh: "old-refresh", expires }), `tokens:${user}`, key);

  /** A small stand-in for the private table and its database functions, with one owner per Discord account. */
  beforeEach(() => {
    links = [];
    for (const [name, value] of Object.entries({ DISCORD_CLIENT_ID: guild, DISCORD_CLIENT_SECRET: "fixture", DISCORD_GUILD_ID: guild, DISCORD_TOKEN_ENCRYPTION_KEY: key })) vi.stubEnv(name, value);
    mocks.cookie.mockReturnValue("b".repeat(64));
    mocks.rpc.mockImplementation(async (name: string, args: Record<string, unknown>) => {
      if (name === "discord_oauth_take") return { error: null, data: { user_id: userId, verifier_cipher: await encrypt("verifier", `oauth:${userId}`, key), redirect_uri: "https://joinsixm.com/api/public/discord/callback", return_path: "/account" } };
      if (name === "discord_link_save") {
        if (links.some((row) => row.discord_id === args["_discord"] && row.user_id !== args["_user"])) return { data: "already_linked", error: null };
        links = [...links.filter((row) => row.user_id !== args["_user"]), { user_id: String(args["_user"]), discord_id: String(args["_discord"]), guild_id: guild, tokens_cipher: String(args["_cipher"]), member: args["_member"] === true }];
        return { data: "saved", error: null };
      }
      if (name === "discord_link_check") {
        const row = links.find((item) => item.user_id === args["_user"] && item.tokens_cipher === args["_previous"]);
        if (row) Object.assign(row, { tokens_cipher: args["_cipher"], member: args["_member"] });
        return { data: Boolean(row), error: null };
      }
      return { data: true, error: null };
    });
    mocks.from.mockImplementation(() => {
      const filters: [keyof Row, unknown][] = [];
      let action: "select" | "delete" | Partial<Row> = "select";
      const run = () => {
        const hits = links.filter((row) => filters.every(([column, value]) => row[column] === value));
        if (action === "delete") links = links.filter((row) => !hits.includes(row));
        else if (action !== "select") for (const row of hits) Object.assign(row, action);
        return { data: hits, error: null };
      };
      const query = {
        select: () => query,
        update: (values: Partial<Row>) => { action = values; return query; },
        delete: () => { action = "delete"; return query; },
        eq: (column: keyof Row, value: unknown) => { filters.push([column, value]); return query; },
        limit: () => query,
        maybeSingle: async () => ({ data: run().data[0] ?? null, error: null }),
        then: (done: (value: unknown) => unknown) => Promise.resolve(run()).then(done),
      };
      return query;
    });
    discord = { token: () => Response.json(tokens), me: () => Response.json({ id: discordId }), member: () => Response.json({ roles: [], pending: false }) };
    vi.stubGlobal("fetch", vi.fn(async (url: string) =>
      url.endsWith("/revoke") ? new Response(null) : url.endsWith("/token") ? discord.token() : url.endsWith("/member") ? discord.member() : discord.me()));
  });

  const callback = async (query: string) =>
    (await discordCallback(new Request(`https://joinsixm.com/api/public/discord/callback?state=${"a".repeat(64)}&${query}`))).headers.get("Location");

  it("connects, notices a departure, takes the member back and disconnects, always with one connection", async () => {
    expect(await callback("code=ok")).toBe("https://joinsixm.com/account?discord=connected");
    expect(links).toMatchObject([{ user_id: userId, member: true }]);
    discord.member = () => new Response(null, { status: 404 });
    expect(await checkDiscord(caller)).toMatchObject({ ok: false, error: expect.stringContaining("can’t see you in the SIXM server") });
    expect(links).toMatchObject([{ member: false }]);
    discord.member = () => Response.json({ roles: [], pending: false });
    expect(await checkDiscord(caller)).toEqual({ ok: true });
    expect(await callback("code=again")).toContain("discord=unchanged");
    expect(links).toMatchObject([{ user_id: userId, member: true }]);
    expect(revoked()).toBe(0);
    expect(await disconnectDiscord(caller)).toEqual({ ok: true });
    expect(links).toEqual([]);
    expect(revoked()).toBe(1);
  });
  it("changes nothing when the member cancels, and tells that apart from a failure", async () => {
    expect(await callback("error=access_denied")).toContain("discord=cancelled");
    expect(fetch).not.toHaveBeenCalled();
    discord.token = () => new Response(null, { status: 503 });
    expect(await callback("code=ok")).toContain("discord=failed");
    expect(links).toEqual([]);
  });
  it("refuses a Discord account another SIXM account uses, without ending that connection", async () => {
    const other = "00000000-0000-4000-8000-000000000031";
    links = [{ user_id: other, discord_id: discordId, guild_id: guild, tokens_cipher: await cipherFor(other), member: true }];
    expect(await callback("code=ok")).toContain("discord=already-linked");
    expect(links).toMatchObject([{ user_id: other, member: true }]);
    expect(revoked()).toBe(0);
  });
  const own = async () => [{ user_id: userId, discord_id: "666666666666666666", guild_id: guild, tokens_cipher: await cipherFor(userId), member: true }];
  it("changes to another Discord account in one step and shows whose it is", async () => {
    links = await own();
    discord.me = () => Response.json({ id: discordId, username: "right_one" });
    expect(await callback("code=ok")).toContain("discord=connected");
    expect(links).toMatchObject([{ user_id: userId, discord_id: discordId, member: true, discord_name: "right_one" }]);
    const ended = vi.mocked(fetch).mock.calls.filter(([url]) => String(url).endsWith("/revoke"));
    expect(ended.map(([, init]) => (init?.body as URLSearchParams).get("token"))).toEqual(["old-access"]);
  });
  it("keeps the current account when a change is cancelled, fails or picks a taken account", async () => {
    links = await own();
    const before = structuredClone(links[0]);
    expect(await callback("error=access_denied")).toContain("discord=cancelled");
    discord.member = () => new Response(null, { status: 503 });
    expect(await callback("code=ok")).toContain("discord=failed");
    discord.member = () => Response.json({ roles: [], pending: false });
    const other = "00000000-0000-4000-8000-000000000031";
    links.push({ user_id: other, discord_id: discordId, guild_id: guild, tokens_cipher: await cipherFor(other), member: true });
    expect(await callback("code=ok")).toContain("discord=already-linked");
    expect(links[0]).toEqual(before);
    expect(links).toHaveLength(2);
    expect(revoked()).toBe(0);
  });
  it("asks for a new connection when the member removed SIXM in Discord", async () => {
    links = [{ user_id: userId, discord_id: discordId, guild_id: guild, tokens_cipher: await cipherFor(userId), member: true }];
    discord.member = () => new Response(null, { status: 401 });
    discord.token = () => Response.json({ error: "invalid_grant" }, { status: 400 });
    expect(await checkDiscord(caller)).toMatchObject({ ok: false, error: expect.stringContaining("connect it again") });
    expect(links).toMatchObject([{ member: false }]);
  });
  it("keeps the verified result through a temporary failure and saves the renewed token", async () => {
    links = [{ user_id: userId, discord_id: discordId, guild_id: guild, tokens_cipher: await cipherFor(userId, 0), member: true }];
    discord.member = () => new Response(null, { status: 429 });
    expect((await checkDiscord(caller)).ok).toBe(false);
    expect(links).toMatchObject([{ member: true }]);
    expect(JSON.parse(await decrypt(links[0]!.tokens_cipher, `tokens:${userId}`, key))).toMatchObject({ refresh: "new-refresh" });
  });

  describe("with the SIXM bot", () => {
    const role = "777777777777777777";
    type Answer = () => Response;
    let server: { joined: boolean; roles: string[]; rules: boolean };
    let sync: Map<string, { user: string; desired: boolean; settled: boolean; error: string | null; retry: number | null }>;
    let bot: { join: Answer | null; roles: Answer; role: Answer | null };
    let calls: { method: string; path: string; body: unknown }[];

    beforeEach(() => {
      vi.stubEnv("DISCORD_BOT_TOKEN", "fixture-bot");
      vi.stubEnv("DISCORD_VERIFIED_ROLE_ID", role);
      server = { joined: false, roles: ["111111111111111111"], rules: false };
      sync = new Map();
      calls = [];
      bot = { join: null, role: null, roles: () => Response.json([{ id: role, permissions: "0", managed: false }]) };
      discord.token = () => Response.json({ ...tokens, scope: "identify guilds.members.read guilds.join" });
      const base = mocks.rpc.getMockImplementation()!;
      // The same rules as the database: every change of membership records the role that should follow.
      const track = () => {
        for (const row of links) {
          const known = sync.get(row.discord_id);
          if (row.member && !known?.desired) sync.set(row.discord_id, { user: row.user_id, desired: true, settled: false, error: null, retry: null });
        }
        for (const [id, item] of sync) if (item.desired && !links.some((row) => row.discord_id === id && row.member)) Object.assign(item, { desired: false, settled: false });
      };
      mocks.rpc.mockImplementation(async (name: string, args: Record<string, unknown>) => {
        track();
        if (name === "discord_role_seen") { for (const item of sync.values()) if (item.desired) item.settled = args["_present"] === true; return { data: null, error: null }; }
        if (name === "discord_role_claim") return { data: [...sync].filter(([, item]) => !item.settled).map(([discord_id, item]) => ({ discord_id, desired: item.desired })), error: null };
        if (name === "discord_role_settle") { Object.assign(sync.get(String(args["_discord"]))!, { settled: args["_error"] === null, error: args["_error"], retry: args["_retry_seconds"] }); return { data: true, error: null }; }
        if (name === "discord_role_state") return { data: [...sync.values()].some((item) => item.desired && item.settled) ? "verified" : "pending", error: null };
        if (name === "discord_sync_claim") return { data: links.filter((row) => row.member), error: null };
        return base(name, args);
      });
      vi.stubGlobal("fetch", vi.fn(async (url: string, init: { method?: string; headers?: Record<string, string>; body?: string } = {}) => {
        if (url.endsWith("/revoke")) return new Response(null);
        if (url.endsWith("/token")) return discord.token();
        if (url.endsWith("/users/@me")) return discord.me();
        if (url.endsWith("/member")) return server.joined ? Response.json({ roles: server.roles, pending: server.rules }) : new Response(null, { status: 404 });
        expect(init.headers?.["Authorization"]).toBe("Bot fixture-bot");
        const path = url.split(`/guilds/${guild}`)[1]!;
        calls.push({ method: init.method!, path, body: init.body ? JSON.parse(init.body) : null });
        if (path === "/roles") return bot.roles();
        if (path === `/members/${discordId}/roles/${role}`) {
          if (bot.role) return bot.role();
          server.roles = server.roles.filter((id) => id !== role).concat(init.method === "PUT" ? [role] : []);
          return new Response(null, { status: 204 });
        }
        if (init.method === "DELETE") return new Response(null, { status: 204 });
        if (bot.join) return bot.join();
        server.joined = true;
        return Response.json({}, { status: 201 });
      }));
    });
    const methods = () => calls.map((call) => `${call.method} ${call.path}`);
    const ROLE = `/members/${discordId}/roles/${role}`;

    it("joins without giving roles, verifies, and only then gives the one role", async () => {
      expect(await callback("code=ok")).toContain("discord=connected");
      expect(calls[0]).toEqual({ method: "PUT", path: `/members/${discordId}`, body: { access_token: "new-access" } });
      expect(methods()).toEqual([`PUT /members/${discordId}`, "GET /roles", `PUT ${ROLE}`]);
      expect(links).toMatchObject([{ member: true }]);
      expect(server.roles).toEqual(["111111111111111111", role]);
      expect(await getDiscordState(caller)).toMatchObject({ joins: true, member: true, role: "verified" });
    });
    it("moves the role when the member changes Discord account", async () => {
      const wrong = "666666666666666666";
      links = [{ user_id: userId, discord_id: wrong, guild_id: guild, tokens_cipher: await cipherFor(userId), member: true }];
      sync.set(wrong, { user: userId, desired: true, settled: true, error: null, retry: null });
      expect(await callback("code=ok")).toContain("discord=connected");
      expect(links).toMatchObject([{ discord_id: discordId, member: true }]);
      expect(methods()).toContain(`DELETE /members/${wrong}/roles/${role}`);
      expect(methods()).toContain(`PUT ${ROLE}`);
      expect(sync.get(wrong)).toMatchObject({ desired: false, settled: true });
    });
    it("only connects a member who did not ask to join, and leaves the server for the next step", async () => {
      discord.token = () => Response.json(tokens);
      expect(await callback("code=ok")).toContain("discord=connected");
      expect(calls).toEqual([]);
      expect(links).toMatchObject([{ user_id: userId, member: false }]);
    });
    it.each([["connect", "identify guilds.members.read"], ["join", "identify guilds.members.read guilds.join"]] as const)("asks Discord for only what %s needs", async (mode, scope) => {
      const base = mocks.from.getMockImplementation()!;
      mocks.from.mockImplementation((table: string) => (table === "discord_oauth_states" ? { insert: async () => ({ error: null }) } : base(table)));
      const started = await startDiscord(caller, { returnPath: "/welcome", mode });
      expect(started.ok && new URL(started.url).searchParams.get("scope")).toBe(scope);
    });
    it("skips joining for someone who is already a member and never gives the role twice", async () => {
      server.joined = true;
      await callback("code=ok");
      expect(methods()).toEqual(["GET /roles", `PUT ${ROLE}`]);
      expect(await checkDiscord(caller)).toEqual({ ok: true });
      expect(calls).toHaveLength(2);
    });
    it("waits for the server rules before anything counts", async () => {
      server.rules = true;
      expect(await callback("code=ok")).toContain("discord=rules");
      expect(links).toMatchObject([{ member: false }]);
      expect(methods()).toEqual([`PUT /members/${discordId}`]);
      expect(await checkDiscord(caller)).toMatchObject({ ok: false, error: expect.stringContaining("Accept its rules") });
      server.rules = false;
      expect(await checkDiscord(caller)).toEqual({ ok: true });
      expect(server.roles).toContain(role);
    });
    it.each([
      ["banned", () => Response.json({ code: 40007 }, { status: 403 })],
      ["server-limit", () => Response.json({ code: 30001 }, { status: 400 })],
      ["not-joined", () => Response.json({ code: 50013 }, { status: 403 })],
      ["not-joined", () => Response.json({ retry_after: 3 }, { status: 429 })],
    ])("keeps the connection without a reward when joining ends in %s", async (outcome, answer) => {
      bot.join = answer;
      expect(await callback("code=ok")).toContain(`discord=${outcome}`);
      expect(links).toMatchObject([{ user_id: userId, member: false }]);
      expect(sync.size).toBe(0);
    });
    it("never adds a Discord account that belongs to another SIXM account", async () => {
      const other = "00000000-0000-4000-8000-000000000031";
      links = [{ user_id: other, discord_id: discordId, guild_id: guild, tokens_cipher: await cipherFor(other), member: false }];
      expect(await callback("code=ok")).toContain("discord=already-linked");
      expect(calls).toEqual([]);
    });
    it.each([
      ["role_unsafe", () => Response.json([{ id: role, permissions: "8", managed: false }])],
      ["role_missing", () => Response.json([])],
    ])("refuses a role that is not safe to give (%s)", async (error, answer) => {
      bot.roles = answer;
      expect(await callback("code=ok")).toContain("discord=connected");
      expect(methods()).not.toContain(`PUT ${ROLE}`);
      expect(sync.get(discordId)).toMatchObject({ settled: false, error });
      expect(await getDiscordState(caller)).toMatchObject({ member: true, role: "pending" });
    });
    it("shows a limited role change as waiting, and the hourly check finishes it", async () => {
      bot.role = () => Response.json({ retry_after: 12.4 }, { status: 429 });
      await callback("code=ok");
      expect(sync.get(discordId)).toMatchObject({ settled: false, error: "rate_limited", retry: 13 });
      bot.role = null;
      expect(await syncDiscord()).toMatchObject({ checked: 1, unanswered: 0 });
      expect(await getDiscordState(caller)).toMatchObject({ role: "verified" });
    });
    it("takes back only its own role on disconnect, and later when Discord does not answer", async () => {
      await callback("code=ok");
      bot.role = () => new Response(null, { status: 503 });
      expect(await disconnectDiscord(caller)).toEqual({ ok: true });
      expect(sync.get(discordId)).toMatchObject({ desired: false, settled: false });
      bot.role = null;
      await syncDiscord();
      expect(server.roles).toEqual(["111111111111111111"]);
      expect(sync.get(discordId)).toMatchObject({ settled: true });
    });
    it("gives the role again to someone who left and returned between two checks", async () => {
      await callback("code=ok");
      server.roles = [];
      expect(await checkDiscord(caller)).toEqual({ ok: true });
      expect(server.roles).toEqual([role]);
    });
    it("joins without the role until the role is set up", async () => {
      vi.stubEnv("DISCORD_VERIFIED_ROLE_ID", "");
      await callback("code=ok");
      expect(methods()).toEqual([`PUT /members/${discordId}`]);
      expect(await getDiscordState(caller)).toMatchObject({ joins: true, member: true, role: "unavailable" });
    });
    it("renews a connection from before automatic joining with its original permissions", async () => {
      server.joined = true;
      links = [{ user_id: userId, discord_id: discordId, guild_id: guild, tokens_cipher: await cipherFor(userId, 0), member: true }];
      discord.token = () => Response.json(tokens);
      expect(await checkDiscord(caller)).toEqual({ ok: true });
      expect(links).toMatchObject([{ member: true }]);
    });
  });
});

describe("the hourly check", () => {
  it("answers only the scheduler", async () => {
    vi.stubEnv("LOVABLE_CRON_SECRET", "fixture-cron");
    const { Route } = await import("@/routes/api/public/discord/sync");
    const post = (Route.options.server as unknown as { handlers: { POST: (input: { request: Request }) => Promise<Response> } }).handlers.POST;
    const call = (authorization?: string) => post({ request: new Request("https://joinsixm.com/api/public/discord/sync", { method: "POST", headers: authorization ? { authorization } : {} }) });
    expect((await call()).status).toBe(401);
    expect((await call("Bearer wrong")).status).toBe(401);
    expect(await (await call("Bearer fixture-cron")).json()).toEqual({ checked: 0, unanswered: 0, roles: 0 });
  });
});
