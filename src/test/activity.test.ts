// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ rpc: vi.fn(), admin: false }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { rpc: m.rpc } }));
vi.mock("@/lib/marketplace.server", () => ({ isAdmin: async () => m.admin }));

import { getActivity, getLiveVisits, recordVisit } from "@/lib/activity.server";
import type { Caller } from "@/lib/marketplace.server";

const id = "11111111-1111-4111-8111-111111111111";
const phone = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148";
const post = (body: object, headers: Record<string, string> = {}) =>
  recordVisit(
    new Request("https://joinsixm.com/api/visit", {
      method: "POST",
      headers: { origin: "https://joinsixm.com", "user-agent": phone, "cf-ipcountry": "SE", ...headers },
      body: JSON.stringify({ id, path: "/account", leave: false, ...body }),
    }),
  );
const caller = {} as Caller;

beforeEach(() => {
  vi.clearAllMocks();
  m.admin = false;
  m.rpc.mockResolvedValue({ data: [], error: null });
});

describe("counting visits", () => {
  it("stores only the page, device type and country", async () => {
    expect(await post({})).toBe(204);
    expect(m.rpc).toHaveBeenCalledExactlyOnceWith("site_visit_ping", { _id: id, _path: "/account", _device: "Phone", _country: "SE", _leave: false });
  });
  it.each([
    ["a preview", {}, { origin: "https://id-preview--x.lovable.app" }],
    ["another site", {}, { origin: "https://example.com" }],
    ["a search robot", {}, { "user-agent": "Googlebot/2.1" }],
    ["an admin page", { path: "/admin/activity" }, {}],
    ["an address with a query, which can hold a code", { path: "/account?code=secret" }, {}],
  ])("does not count %s", async (_name, body, headers) => {
    await post(body, headers);
    expect(m.rpc).not.toHaveBeenCalled();
  });
});

describe("reading visits and activity", () => {
  it("gives a member who is not an admin nothing", async () => {
    expect(await getLiveVisits(caller)).toBeNull();
    expect(await getActivity(caller, { filter: "all", page: 1 })).toBeNull();
    expect(m.rpc).not.toHaveBeenCalled();
  });
  it("shows 50 rows a page and says when there are older ones", async () => {
    m.admin = true;
    m.rpc.mockResolvedValue({ data: Array.from({ length: 51 }, (_, n) => ({ id: String(n) })), error: null });
    const page = await getActivity(caller, { filter: "accounts", page: 2 });
    expect(page?.items).toHaveLength(50);
    expect(page?.more).toBe(true);
    expect(m.rpc).toHaveBeenCalledWith("admin_activity", { _category: "accounts", _limit: 51, _offset: 50 });
  });
});
