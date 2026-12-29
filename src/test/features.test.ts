import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ rpc: vi.fn(), insert: vi.fn(), notify: vi.fn(), isAdmin: vi.fn(), from: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { rpc: m.rpc, from: m.from } }));
vi.mock("@/lib/marketplace.server", () => ({ isAdmin: m.isAdmin }));
vi.mock("@lovable.dev/email-js", () => ({ notifyOwner: m.notify }));

import { visibleDocumentation } from "@/lib/documentation.server";
import { requireFeature } from "@/lib/feature-middleware";
import { ALL_CLOSED, FEATURE_IDS, featureHead, parseFeatureAccess } from "@/lib/features";
import { featureAllowed, setFeatureAccess } from "@/lib/features.server";
import type { Caller } from "@/lib/marketplace.server";
import { partnerSchema } from "@/lib/partners";
import { listPartners, setPartnerStatus, submitPartner } from "@/lib/partners.server";
import { pageHead } from "@/lib/seo";

const caller = { userId: "10000000-0000-4000-8000-000000000001", supabase: {} } as unknown as Caller;
const enquiry = {
  name: "Test Person",
  email: "partner@example.com",
  kind: "server_owner",
  community: "Vice Nights",
  link: "discord.gg/example",
  message: "We run a roleplay server and want to test.",
};

beforeEach(() => {
  vi.resetAllMocks();
  m.from.mockReturnValue({ insert: m.insert });
  m.insert.mockResolvedValue({ error: null });
});

describe("feature access", () => {
  it("opens one feature without opening another", () => {
    for (const id of FEATURE_IDS) {
      const access = parseFeatureAccess([{ feature: id, is_public: true }]);
      expect(FEATURE_IDS.filter((other) => access[other])).toEqual([id]);
    }
  });

  it("keeps everything closed when nothing could be read", () => {
    expect(parseFeatureAccess(null)).toEqual(ALL_CLOSED);
  });

  it("refuses the caller unless the database says yes", async () => {
    const ask = (data: unknown, error: unknown = null) =>
      featureAllowed({ rpc: vi.fn().mockResolvedValue({ data, error }) } as unknown as Caller["supabase"], "marketplace");
    expect(await ask(true)).toBe(true);
    expect(await ask(false)).toBe(false);
    expect(await ask(null)).toBe(false);
    expect(await ask(true, { message: "down" })).toBe(false);
  });

  it("stops a direct call to a closed feature before the handler runs", async () => {
    const run = async (data: boolean) => {
      const next = vi.fn().mockResolvedValue("handled");
      const guard = requireFeature("server_hosting").options.server as unknown as (input: unknown) => Promise<unknown>;
      const rpc = vi.fn().mockResolvedValue({ data, error: null });
      const result = await guard({ next, context: { supabase: { rpc } } }).catch(() => "refused");
      expect(rpc).toHaveBeenCalledWith("feature_allowed", { _feature: "server_hosting" });
      return { result, called: next.mock.calls.length };
    };
    expect(await run(false)).toEqual({ result: "refused", called: 0 });
    expect(await run(true)).toEqual({ result: "handled", called: 1 });
  });

  it("reports a refused change instead of success", async () => {
    m.rpc.mockResolvedValue({ data: "forbidden", error: null });
    expect(await setFeatureAccess({ userId: caller.userId, email: "" }, { feature: "marketplace", isPublic: true })).toMatchObject({ ok: false });
    m.rpc.mockResolvedValue({ data: "no_file", error: null });
    expect(await setFeatureAccess({ userId: caller.userId, email: "" }, { feature: "public_download", isPublic: true })).toMatchObject({ ok: false });
  });

  it("hides a closed feature from search engines", () => {
    const head = pageHead({ title: "Open", description: "Open", path: "/docs" });
    expect(featureHead("documentation", false, head).meta).toContainEqual({ name: "robots", content: "noindex" });
    expect(featureHead("documentation", true, head)).toBe(head);
  });

  it("leaves hosting and developer guides out for readers without those features", () => {
    const slugs = (groups: ReturnType<typeof visibleDocumentation>) => groups.flatMap((group) => group.topics.map((topic) => topic.slug));
    const open = { ...ALL_CLOSED, documentation: true };
    const reader = slugs(visibleDocumentation(() => false, open));
    expect(reader).toContain("join-server");
    const admin = visibleDocumentation(() => true, open);
    expect(slugs(admin).filter((slug) => !reader.includes(slug))).toEqual(["create-server", "fivem-import", "server-agent", "networking"]);
    expect(admin.flatMap((group) => group.topics).filter((topic) => topic.adminOnly)).toHaveLength(4);
  });
});

describe("partner enquiries", () => {
  it("stores an enquiry before telling the owner", async () => {
    expect(await submitPartner(enquiry, "")).toEqual({ ok: true });
    expect(m.insert).toHaveBeenCalledWith(expect.objectContaining({ kind: "server_owner", link: "https://discord.gg/example" }));
    expect(m.notify).toHaveBeenCalledTimes(1);
  });

  it("does not claim success or email when nothing was stored", async () => {
    m.insert.mockResolvedValue({ error: { code: "500" } });
    expect(await submitPartner(enquiry, "")).toMatchObject({ ok: false });
    expect(m.notify).not.toHaveBeenCalled();
  });

  it("does not email about a bot", async () => {
    expect(await submitPartner(enquiry, "filled")).toEqual({ ok: true });
    expect(m.notify).not.toHaveBeenCalled();
  });

  it("refuses unsafe links and extra fields", () => {
    expect(partnerSchema.safeParse({ ...enquiry, link: "javascript:alert(1)" }).success).toBe(false);
    expect(partnerSchema.safeParse({ ...enquiry, status: "accepted" }).success).toBe(false);
    expect(partnerSchema.safeParse({ ...enquiry, link: "" }).success).toBe(true);
  });

  it("shows and changes enquiries only for admins", async () => {
    m.isAdmin.mockResolvedValue(false);
    expect(await listPartners(caller, { page: 1 })).toBeNull();
    expect(await setPartnerStatus(caller, { id: caller.userId, status: "accepted" })).toMatchObject({ ok: false });
    expect(m.from).not.toHaveBeenCalled();
  });
});
