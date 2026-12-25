import { describe, expect, it } from "vitest";

import { controlState, grantable, heartbeatSchema, isFresh, isServerAddress, parseRooms, registerSchema } from "@/lib/agent";
import { handleAgentRequest, type AgentRpc } from "@/lib/agent.server";
import { parseDirectory, seatLine } from "@/lib/servers";

const LICENSE = `sixm_live_${"a".repeat(40)}`;
const TOKEN = `sixm_agent_${"b".repeat(64)}`;
const post = (action: string, body: unknown, headers: Record<string, string> = {}) =>
  [new Request(`https://joinsixm.com/api/public/sixm-agent/v1/${action}`, { method: "POST", body: JSON.stringify(body), headers }), action] as const;
const report = { name: "Vice Nights", address: "203.0.113.5:30121", players: 2, reserved: 1, capacity: 32, tickRate: 30 };

function recorder(answer: Record<string, unknown>) {
  const calls: { fn: string; args: Record<string, unknown> }[] = [];
  const rpc: AgentRpc = async (fn, args) => {
    calls.push({ fn, args });
    return { data: answer, error: null };
  };
  return { calls, rpc };
}

describe("live controls", () => {
  const online = { online: true, capabilities: ["status", "announce"], permissions: ["announce", "kick"] };
  it("are enabled only by permission, a live connection and a reported capability", () => {
    expect(controlState("announce", online)).toEqual({ enabled: true, reason: null });
    expect(controlState("kick", online).enabled).toBe(false);
    expect(controlState("announce", { ...online, online: false }).reason).toBe("The server is not connected.");
    expect(controlState("announce", { ...online, permissions: [] }).reason).toBe("You do not have permission for this.");
  });

  it("let a staff manager hand out only what they hold, never staff management", () => {
    expect(grantable(["players", "staff"], false)).toEqual(["players"]);
    expect(grantable([], true)).toContain("staff");
  });

  it("treat a report older than 90 seconds as offline", () => {
    const now = Date.parse("2026-12-25T12:00:00Z");
    expect(isFresh("2026-12-25T11:59:00Z", now)).toBe(true);
    expect(isFresh("2026-12-25T11:58:29Z", now)).toBe(false);
    expect(isFresh(null, now)).toBe(false);
  });
});

describe("agent reports", () => {
  it("accept the runtime's limits and nothing above them", () => {
    expect(heartbeatSchema.safeParse(report).success).toBe(true);
    expect(heartbeatSchema.safeParse({ ...report, capacity: 64 }).success).toBe(false);
    expect(heartbeatSchema.safeParse({ ...report, players: 33 }).success).toBe(false);
    expect(heartbeatSchema.safeParse({ ...report, rooms: Array.from({ length: 4 }, (_, i) => ({ id: `r${i}`, name: "", players: 0, capacity: 32 })) }).success).toBe(false);
    expect(heartbeatSchema.safeParse({ ...report, extra: 1 }).success).toBe(false);
  });

  it("accept only IPv4 and a port from 1024 to 65535 as an address", () => {
    expect(isServerAddress("203.0.113.5:30121")).toBe(true);
    expect(isServerAddress("203.0.113.5:80")).toBe(false);
    expect(isServerAddress("300.0.113.5:30121")).toBe(false);
    expect(isServerAddress("play.example.com:30121")).toBe(false);
  });

  it("keep rooms separate and inside the runtime limit", () => {
    expect(parseRooms([{ id: "freeroam", name: "Free Roam", players: 40, capacity: 64 }])).toEqual([{ id: "freeroam", name: "Free Roam", players: 32, capacity: 32 }]);
    expect(registerSchema.safeParse({ license: "sixm_live_short", version: "0.20.65", protocol: 1 }).success).toBe(false);
  });
});

describe("agent endpoint", () => {
  it("refuses browsers, unknown actions and other methods before touching the database", async () => {
    const { calls, rpc } = recorder({ ok: true });
    expect((await handleAgentRequest(...post("register", {}, { origin: "https://example.com" }), rpc)).status).toBe(403);
    expect((await handleAgentRequest(...post("shell", {}), rpc)).status).toBe(404);
    expect((await handleAgentRequest(new Request("https://joinsixm.com/x"), "heartbeat", rpc)).status).toBe(405);
    expect((await handleAgentRequest(...post("heartbeat", report), rpc)).status).toBe(401);
    expect((await handleAgentRequest(...post("heartbeat", report, { authorization: "Bearer nope" }), rpc)).status).toBe(401);
    expect((await handleAgentRequest(...post("heartbeat", { ...report, capacity: 128 }, { authorization: `Bearer ${TOKEN}` }), rpc)).status).toBe(400);
    expect(calls).toHaveLength(0);
  });

  it("registers with a license and never sends the license or the session token to the database", async () => {
    const { calls, rpc } = recorder({ ok: true, server_id: "s", slug: "vice", name: "Vice", mode: "rp", capacity: 16, capabilities: ["status"], expires_in: 3600, heartbeat_seconds: 30 });
    const response = await handleAgentRequest(...post("register", { license: LICENSE, version: "0.20.65", protocol: 1, capabilities: ["status"] }), rpc);
    const body = (await response.json()) as { token: string; capacity: number };
    expect(response.status).toBe(200);
    expect(body.token).toMatch(/^sixm_agent_[0-9a-f]{64}$/);
    expect(body.capacity).toBe(16);
    const sent = JSON.stringify(calls);
    expect(sent).not.toContain(LICENSE);
    expect(sent).not.toContain(body.token);
    expect(calls[0]?.args["_verifier"]).toMatch(/^[0-9a-f]{64}$/);
  });

  it("maps refusals to their status codes", async () => {
    const auth = { authorization: `Bearer ${TOKEN}` };
    const status = async (error: string, action = "heartbeat", body: unknown = report) =>
      (await handleAgentRequest(...post(action, body, auth), recorder({ ok: false, error }).rpc)).status;
    expect(await status("unauthorized")).toBe(401);
    expect(await status("rate_limit")).toBe(429);
    expect(await status("not_found", "ack", { id: crypto.randomUUID(), result: "ok" })).toBe(404);
    expect(await status("expired", "ack", { id: crypto.randomUUID(), result: "ok" })).toBe(410);
    expect(await status("invalid", "verify-player", { ticket: "c".repeat(64) })).toBe(400);
    const failing: AgentRpc = async () => ({ data: null, error: new Error("down") });
    expect((await handleAgentRequest(...post("heartbeat", report, auth), failing)).status).toBe(503);
  });
});

describe("public server list", () => {
  it("shows active plus reserved players against real capacity and drops unknown rows", () => {
    const servers = parseDirectory(
      [
        { id: "1", slug: "vice", name: "Vice", mode: "rp", players: 40, reserved: 5, capacity: 128, rooms: [] },
        { id: "2", slug: "bad", name: "Bad", mode: "world", players: 1, reserved: 0, capacity: 2 },
      ],
      parseRooms,
    );
    expect(servers).toHaveLength(1);
    expect(servers[0]).toMatchObject({ players: 32, reserved: 0, capacity: 32 });
    expect(seatLine({ players: 2, reserved: 1, capacity: 32 })).toBe("2 + 1 reserved / 32");
    expect(seatLine({ players: 2, reserved: 0, capacity: 16 })).toBe("2 / 16");
  });
});
