import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ adminRpc: vi.fn(), client: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { rpc: mocks.adminRpc } }));
vi.mock("@supabase/supabase-js", () => ({ createClient: mocks.client }));

import { listScripts, setOfficial, type Caller } from "@/lib/marketplace.server";
import { getMetrics } from "@/lib/servers.server";
import { serverMetricsSchema } from "@/lib/servers";

const actor = "10000000-0000-4000-8000-000000000001";
const id = "20000000-0000-4000-8000-000000000001";
function caller(rpc: ReturnType<typeof vi.fn>): Caller {
  return { userId: actor, supabase: { rpc } as unknown as Caller["supabase"] };
}
beforeEach(() => { vi.resetAllMocks(); });

describe("official SIXM provenance", () => {
  it("refuses a member without sending a privileged write", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: false, error: null });
    expect((await setOfficial(caller(rpc), { scriptId: id, official: true })).ok).toBe(false);
    expect(mocks.adminRpc).not.toHaveBeenCalled();
  });
  it("uses the verified admin identity and independent database ownership check", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: true, error: null });
    mocks.adminRpc.mockResolvedValue({ data: true, error: null });
    expect(await setOfficial(caller(rpc), { scriptId: id, official: true })).toEqual({ ok: true });
    expect(mocks.adminRpc).toHaveBeenCalledWith("script_official_set", { _actor: actor, _script: id, _official: true });
    mocks.adminRpc.mockResolvedValue({ data: false, error: null });
    expect((await setOfficial(caller(rpc), { scriptId: id, official: true })).ok).toBe(false);
  });
  it("queries approved official and community collections independently", async () => {
    vi.stubEnv("SUPABASE_URL", "https://example.invalid");
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "test-publishable");
    const query = { select: vi.fn(), eq: vi.fn(), order: vi.fn(), range: vi.fn() };
    query.select.mockReturnValue(query); query.eq.mockReturnValue(query); query.order.mockReturnValue(query);
    query.range.mockResolvedValue({ data: [], count: 0, error: null });
    mocks.client.mockReturnValue({ from: () => query });
    await listScripts({ q: "", category: "", page: 1 });
    expect(query.eq).toHaveBeenCalledWith("status", "approved");
    expect(query.eq).toHaveBeenCalledWith("is_official", false);
    query.eq.mockClear();
    await listScripts({ q: "", category: "", page: 2, official: true });
    expect(query.eq).toHaveBeenCalledWith("is_official", true);
    expect(query.range).toHaveBeenLastCalledWith(24, 47);
    vi.unstubAllEnvs();
  });
});

describe("private server statistics", () => {
  it("requires accepted per-server activity permission before reading", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: ["players"], error: null });
    mocks.adminRpc.mockResolvedValue({ data: ["players"], error: null });
    expect(await getMetrics(caller(rpc), id)).toBeNull();
    expect(mocks.adminRpc).not.toHaveBeenCalledWith("server_metrics", expect.anything());
  });
  it("returns genuine empty statistics without invented values", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: ["activity"], error: null });
    mocks.adminRpc.mockResolvedValueOnce({ data: ["activity"], error: null }).mockResolvedValueOnce({ data: { samples: [] }, error: null });
    expect(await getMetrics(caller(rpc), id)).toEqual({ samples: [] });
    expect(mocks.adminRpc).toHaveBeenCalledWith("server_metrics", { _actor: actor, _server: id });
  });
  it("accepts hourly sampled totals and preserves missing tick rate", () => {
    const sample = { at: "2026-12-26T05:00:00+00:00", reports: 2, averagePlayers: 6, peakPlayers: 8, averageReserved: 3, averageTick: null };
    expect(serverMetricsSchema.parse({ samples: [sample] }).samples[0]).toEqual(sample);
    expect(serverMetricsSchema.safeParse({ samples: [{ ...sample, reports: 13 }] }).success).toBe(false);
    expect(serverMetricsSchema.safeParse({ samples: [{ ...sample, peakPlayers: 128 }] }).success).toBe(false);
  });
});
