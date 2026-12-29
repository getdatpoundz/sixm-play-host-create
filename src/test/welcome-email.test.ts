// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ rpc: vi.fn(), send: vi.fn(), url: "" }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { rpc: m.rpc } }));
vi.mock("@tanstack/react-start/server", () => ({ getRequest: () => ({ url: m.url }) }));
vi.mock("@/lib/email-templates/send-email", () => ({ sendTemplateEmail: m.send }));

import { sendWelcomeEmail } from "@/lib/welcome-email.server";

const names = () => m.rpc.mock.calls.map(([name]) => name);

beforeEach(() => {
  vi.clearAllMocks();
  m.url = "https://joinsixm.com/_serverFn/x";
  m.rpc.mockImplementation(async (name: string) => ({ data: name === "welcome_email_claim" ? "player@example.test" : null, error: null }));
  m.send.mockResolvedValue({ sent: true });
});

describe("the welcome email", () => {
  it("goes to the reserved address and is then finished", async () => {
    await sendWelcomeEmail("u1");
    expect(m.send).toHaveBeenCalledExactlyOnceWith("welcome", "player@example.test", { idempotencyKey: "welcome-u1" });
    expect(names()).toEqual(["welcome_email_claim", "welcome_email_done"]);
  });
  it("sends nothing when the account has no email coming", async () => {
    m.rpc.mockResolvedValue({ data: null, error: null });
    await sendWelcomeEmail("u1");
    expect(m.send).not.toHaveBeenCalled();
  });
  it("never sends from a preview", async () => {
    m.url = "https://id-preview--317d45da-dd15-4503-8dd5-c21a77aeb4cf.lovable.app/";
    await sendWelcomeEmail("u1");
    expect(m.rpc).not.toHaveBeenCalled();
  });
  it("lets the page continue when sending fails, stays unfinished and logs no address", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    m.send.mockRejectedValue(new Error("player@example.test refused"));
    await expect(sendWelcomeEmail("u1")).resolves.toBeUndefined();
    expect(names()).toEqual(["welcome_email_claim"]);
    expect(JSON.stringify(log.mock.calls)).not.toContain("player@");
  });
});
