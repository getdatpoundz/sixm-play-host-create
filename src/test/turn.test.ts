import { describe, expect, it } from "vitest";

import { handleTurnRequest, type TurnEnv } from "@/lib/turn.server";

const env: TurnEnv = {
  supabaseUrl: "https://db.test",
  publishableKey: "pub",
  turnKeyId: "abcdef0123456789",
  turnKeyToken: "tok",
};
const JWT = "aaa.bbb.ccc";
const ORIGIN = "http://127.0.0.1:5173";
type Call = { url: string; init: RequestInit };

function post(body = "{}", headers: Record<string, string> = { authorization: `Bearer ${JWT}`, origin: ORIGIN }) {
  return new Request("https://joinsixm.com/api/public/sixm-turn", { method: "POST", body, headers });
}
function net(gate: unknown, cf: unknown, calls: Call[] = [], gateStatus = 200, cfStatus = 200) {
  return (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return Promise.resolve(
      url.startsWith("https://db.test")
        ? new Response(JSON.stringify(gate), { status: gateStatus })
        : new Response(JSON.stringify(cf), { status: cfStatus }),
    );
  };
}
const CF = {
  iceServers: [
    { urls: ["stun:stun.cloudflare.com:3478", "stun:stun.cloudflare.com:53"] },
    {
      urls: [
        "turn:turn.cloudflare.com:3478?transport=udp",
        "turn:turn.cloudflare.com:53?transport=udp",
        "turns:turn.cloudflare.com:443?transport=tcp",
        "turn:evil.example.com:3478",
        "turn:turn.cloudflare.com.evil.io:3478",
      ],
      username: "u",
      credential: "c",
      extra: "x",
    },
    { urls: ["turn:other.example:1"], username: "u2", credential: "c2" },
  ],
};

describe("sixm-turn broker", () => {
  it("answers the preflight from the local launcher only", async () => {
    const ok = await handleTurnRequest(
      new Request("https://x.test", { method: "OPTIONS", headers: { origin: ORIGIN } }),
      env,
      net({}, {}),
    );
    expect(ok.status).toBe(204);
    expect(ok.headers.get("access-control-allow-origin")).toBe(ORIGIN);
    expect(ok.headers.get("access-control-allow-headers")).toBe("authorization, content-type, accept");
    expect(ok.headers.get("cache-control")).toBe("no-store");
  });

  it("refuses every other origin without calling anything", async () => {
    for (const origin of [
      "https://joinsixm.com",
      "http://localhost:5173",
      "http://127.0.0.1",
      "https://127.0.0.1:1",
      "http://127.0.0.1:70000",
      "http://127.0.0.1:80.evil.io",
    ]) {
      const calls: Call[] = [];
      const r = await handleTurnRequest(
        post("{}", { authorization: `Bearer ${JWT}`, origin }),
        env,
        net({ state: "ok" }, CF, calls),
      );
      expect([origin, r.status, r.headers.get("access-control-allow-origin"), calls.length]).toEqual([origin, 403, null, 0]);
      expect(r.headers.get("cache-control")).toBe("no-store");
    }
  });

  it("checks method, bearer token and the empty body before any upstream call", async () => {
    const calls: Call[] = [];
    const f = net({ state: "ok" }, CF, calls);
    expect((await handleTurnRequest(new Request("https://x.test", { method: "GET" }), env, f)).status).toBe(405);
    expect((await handleTurnRequest(post("{}", {}), env, f)).status).toBe(401);
    expect((await handleTurnRequest(post("{}", { authorization: "Bearer nope" }), env, f)).status).toBe(401);
    for (const body of ["", "[]", "null", '{"ttl":86400}', '{"url":"https://x"}', "x".repeat(500)]) {
      expect((await handleTurnRequest(post(body), env, f)).status).toBe(400);
    }
    expect(calls.length).toBe(0);
  });

  it("lets the database gate decide, using the caller's own token", async () => {
    const calls: Call[] = [];
    expect((await handleTurnRequest(post(), env, net({ state: "limited" }, CF, calls))).status).toBe(429);
    expect(calls.length).toBe(1);
    expect(calls[0]?.url).toBe("https://db.test/rest/v1/rpc/sixm_turn_gate");
    expect((calls[0]?.init.headers as Record<string, string>)["authorization"]).toBe(`Bearer ${JWT}`);
    expect(calls[0]?.init.redirect).toBe("manual");
    expect((await handleTurnRequest(post(), env, net({ state: "unavailable" }, CF))).status).toBe(403);
    expect((await handleTurnRequest(post(), env, net({}, CF, [], 401))).status).toBe(401);
    expect((await handleTurnRequest(post(), env, net({}, CF, [], 500))).status).toBe(503);
    expect((await handleTurnRequest(post(), env, net({ state: "ok" }, CF, [], 302))).status).toBe(503);
  });

  it("fails closed with 503 when the TURN key is missing and never calls Cloudflare", async () => {
    for (const broken of [
      { ...env, turnKeyId: undefined },
      { ...env, turnKeyToken: "" },
      { ...env, turnKeyId: "../x" },
    ]) {
      const calls: Call[] = [];
      const r = await handleTurnRequest(post(), broken, net({ state: "ok" }, CF, calls));
      expect([r.status, calls.length, r.headers.get("cache-control")]).toEqual([503, 1, "no-store"]);
    }
  });

  it("returns only verified turn.cloudflare.com TURN urls, without port 53", async () => {
    const calls: Call[] = [];
    const r = await handleTurnRequest(post(), env, net({ state: "ok" }, CF, calls));
    expect(r.status).toBe(200);
    expect(r.headers.get("cache-control")).toBe("no-store");
    expect(await r.json()).toEqual({
      iceServers: [
        {
          urls: ["turn:turn.cloudflare.com:3478?transport=udp", "turns:turn.cloudflare.com:443?transport=tcp"],
          username: "u",
          credential: "c",
        },
      ],
    });
    expect(calls[1]?.url).toBe(
      "https://rtc.live.cloudflare.com/v1/turn/keys/abcdef0123456789/credentials/generate-ice-servers",
    );
    expect(calls[1]?.init.body).toBe('{"ttl":3600}');
    expect(calls[1]?.init.redirect).toBe("manual");
    expect((calls[1]?.init.headers as Record<string, string>)["authorization"]).toBe("Bearer tok");
  });

  it("works without an origin and turns Cloudflare failures into 502", async () => {
    expect((await handleTurnRequest(post("{}", { authorization: `Bearer ${JWT}` }), env, net({ state: "ok" }, CF))).status).toBe(200);
    expect((await handleTurnRequest(post(), env, net({ state: "ok" }, {}, [], 200, 500))).status).toBe(502);
    expect((await handleTurnRequest(post(), env, net({ state: "ok" }, CF, [], 200, 302))).status).toBe(502);
    const stunOnly = { iceServers: [{ urls: ["stun:stun.cloudflare.com:3478"] }] };
    expect((await handleTurnRequest(post(), env, net({ state: "ok" }, stunOnly))).status).toBe(502);
  });
});
