// @vitest-environment node
import { EmailAPIError } from "@lovable.dev/email-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { newsPreference } from "@/lib/account-mail.server";
import { handleConfirmationEvent } from "@/lib/confirmation-event.server";
import { DISCORD_URL } from "@/lib/site";
import { welcomeAccount } from "@/lib/welcome.server";

const m = vi.hoisted(() => ({
  get: vi.fn(),
  update: vi.fn(),
  access: vi.fn(),
  tickets: vi.fn(),
  winners: vi.fn(),
  send: vi.fn(),
  subscribe: vi.fn(),
  preference: vi.fn(),
}));
vi.mock("@lovable.dev/email-js", async (original) => ({
  ...(await original<object>()),
  sendLovableEmail: m.send,
  getEmailUnsubscribe: m.preference,
  setEmailUnsubscribe: m.subscribe,
}));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    auth: { admin: { getUserById: m.get, updateUserById: m.update } },
    rpc: (name: string) => (name === "has_role" ? { data: false } : m.tickets()),
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: m.access, limit: m.winners }) }) }),
  },
}));

const id = "550e8400-e29b-41d4-a716-446655440000";
const email = "test@example.com";
const session = { session: supabaseAdmin };
const user = {
  id,
  email,
  email_confirmed_at: "",
  app_metadata: {} as Record<string, unknown>,
  user_metadata: { sixm_news: true, email: "other@example.com", sixm_welcome: true },
};
const entry = {
  code: "ABCD2345",
  tickets: 1,
  qualified: 0,
  awaiting_discord: 0,
  awaiting_email: 0,
  complete: true,
  needs_name: false,
  needs_discord: false,
  entered: true,
  selected: false,
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("LOVABLE_API_KEY", "fixture");
  vi.stubEnv("SIXM_CONFIRMATION_SECRET", "fixture");
  user.email = email;
  user.email_confirmed_at = new Date().toISOString();
  user.app_metadata = { provider: "email" };
  m.get.mockResolvedValue({ data: { user } });
  m.update.mockImplementation(async (_id, patch) => {
    Object.assign(user.app_metadata, patch.app_metadata);
    return { error: null };
  });
  m.access.mockResolvedValue({ data: null });
  m.winners.mockResolvedValue({ data: [] });
  m.tickets.mockResolvedValue({ data: entry });
  m.send.mockResolvedValue({ success: true, status: "queued", send_id: "fixture" });
  m.subscribe.mockImplementation(async (input) => ({ subscribed: input.subscribed }));
  m.preference.mockResolvedValue({ subscribed: true });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("confirmation receipt", () => {
  it("only sends to the confirmed account and renders the real links in both formats", async () => {
    expect(await welcomeAccount(id, session)).toBe("accepted");
    const payload = m.send.mock.calls[0]![0];
    expect(payload).toMatchObject({
      to: email,
      purpose: "transactional",
      essential: true,
      idempotency_key: "sixm-welcome-" + id,
    });
    for (const body of [payload.html, payload.text]) {
      expect(body).toContain("https://joinsixm.com/account?next=tester");
      expect(body).toContain(DISCORD_URL);
      expect(body).toContain("ticket does not guarantee access");
      expect(body).not.toContain("other@example.com");
    }
    expect(user.app_metadata).toMatchObject({
      provider: "email",
      sixm_welcome: { acceptedAt: expect.any(String) },
    });
    expect(await welcomeAccount(id, session)).toBe("skipped");
    expect(m.send).toHaveBeenCalledTimes(1);
    expect(m.subscribe).not.toHaveBeenCalled();
  });

  it("does not backfill old accounts, send before verification or trust old events", async () => {
    user.email_confirmed_at = "";
    expect(await welcomeAccount(id, session)).toBe("skipped");
    user.email_confirmed_at = "2024-01-01T00:00:00Z";
    expect(await welcomeAccount(id, session)).toBe("skipped");
    expect(await welcomeAccount(id, { confirmedAt: "2023-01-01T00:00:00Z" })).toBe("skipped");
    expect(m.send).not.toHaveBeenCalled();
  });

  it.each([
    ["approved", false, "access is approved"],
    ["revoked", true, "no longer active"],
    ["pending", false, "awaiting review"],
    [null, true, "selected in the beta draw"],
    [null, false, "Connect Discord"],
  ])(
    "reports access %s and selection %s without granting anything",
    async (status, selected, phrase) => {
      m.access.mockResolvedValue({ data: { status } });
      m.tickets.mockResolvedValue({
        data: {
          ...entry,
          selected,
          needs_discord: true,
          entered: false,
          complete: false,
          tickets: 0,
        },
      });
      await welcomeAccount(id, session);
      expect(m.send.mock.calls[0]![0].text).toContain(phrase);
    },
  );

  it("reuses one provider key across concurrent tabs, network failures and a 503", async () => {
    m.send
      .mockRejectedValueOnce(new TypeError("response lost"))
      .mockRejectedValueOnce(new EmailAPIError(503, "queue", null));
    const replies = await Promise.all([welcomeAccount(id, session), welcomeAccount(id, session)]);
    expect(replies).toEqual(["accepted", "accepted"]);
    expect(m.send).toHaveBeenCalledTimes(4);
    expect(new Set(m.send.mock.calls.map(([payload]) => payload.idempotency_key))).toEqual(
      new Set(["sixm-welcome-" + id]),
    );
  });

  it("reuses the provider key if acceptance was not saved", async () => {
    m.update.mockResolvedValueOnce({ error: true });
    await expect(welcomeAccount(id, session)).rejects.toThrow();
    expect(await welcomeAccount(id, session)).toBe("accepted");
    expect(m.send.mock.calls[0]![0].idempotency_key).toBe(m.send.mock.calls[1]![0].idempotency_key);
  });

  it("bounds retries when the provider stays down", async () => {
    m.send.mockRejectedValue(new EmailAPIError(503, "unavailable", null));
    expect(await welcomeAccount(id, session)).toEqual({ retryAfter: 30 });
    expect(m.send).toHaveBeenCalledTimes(3);
    expect(m.update).not.toHaveBeenCalled();
  });

  it.each(["failed", "suppressed", "bounced", "rejected"])(
    "does not mark %s as accepted",
    async (status) => {
      m.send.mockResolvedValue({ success: false, status });
      expect(await welcomeAccount(id, session)).toBe("rejected");
      expect(m.send).toHaveBeenCalledTimes(1);
      expect(m.update).not.toHaveBeenCalled();
    },
  );
});

describe("server confirmation event", () => {
  function event(secret = "fixture", extra = {}, origin = "https://joinsixm.com") {
    return handleConfirmationEvent(
      new Request(origin + "/api/internal/account-confirmed", {
        method: "POST",
        headers: { authorization: "Bearer " + secret },
        body: JSON.stringify({
          user_id: id,
          email_confirmed_at: user.email_confirmed_at,
          ...extra,
        }),
      }),
    );
  }

  it("rejects unknown senders, preview hosts and recipient overrides before looking up an account", async () => {
    expect((await event("wrong")).status).toBe(401);
    expect((await event("fixture", {}, "http://localhost:5173")).status).toBe(404);
    expect((await event("fixture", { email })).status).toBe(400);
    vi.stubEnv("SIXM_CONFIRMATION_SECRET", "");
    expect((await event()).status).toBe(404);
    expect(m.get).not.toHaveBeenCalled();
  });

  it("works without a browser session and deduplicates a delayed event", async () => {
    user.email_confirmed_at = new Date(Date.now() - 3_600_000).toISOString();
    m.winners.mockResolvedValue({ data: [{ user_id: id }] });
    expect((await event()).status).toBe(204);
    expect((await event()).status).toBe(204);
    expect(m.tickets).not.toHaveBeenCalled();
    expect(m.send).toHaveBeenCalledTimes(1);
    expect(m.send.mock.calls[0]![0].text).toContain("selected in the beta draw");
  });

  it("respects Retry-After and surfaces permanent provider failures without retrying", async () => {
    m.send.mockRejectedValueOnce(new EmailAPIError(429, "busy", 90));
    const response = await event();
    expect(response.status).toBe(503);
    expect(response.headers.get("Retry-After")).toBe("90");
    m.send.mockRejectedValueOnce(new EmailAPIError(400, "bad request", null));
    expect((await event()).status).toBe(422);
    expect(m.send).toHaveBeenCalledTimes(2);
    expect(m.update).not.toHaveBeenCalled();
  });
});

describe("optional news and events", () => {
  it("requires explicit consent for the same address, even when provider defaults to subscribed", async () => {
    expect(await newsPreference(id)).toBe(false);
    expect(m.preference).not.toHaveBeenCalled();
    expect(await newsPreference(id, true)).toBe(true);
    expect(await newsPreference(id)).toBe(true);
    user.email = "changed@example.com";
    expect(await newsPreference(id)).toBe(false);
    expect(m.send).not.toHaveBeenCalled();
  });

  it("honours provider opt-outs and does not let an unsubscribe disable account mail", async () => {
    await newsPreference(id, true);
    m.preference.mockResolvedValue({ subscribed: false });
    expect(await newsPreference(id)).toBe(false);
    await newsPreference(id, false);
    expect(m.subscribe).toHaveBeenLastCalledWith(
      { recipient: email, domain: "joinsixm.com", subscribed: false },
      expect.anything(),
    );
    expect(await welcomeAccount(id, session)).toBe("accepted");
    expect(await newsPreference(id)).toBe(false);
  });

  it("fails closed when the provider cannot save either change", async () => {
    m.subscribe.mockRejectedValueOnce(new Error("offline"));
    await expect(newsPreference(id, true)).rejects.toThrow();
    expect(await newsPreference(id)).toBe(false);
    await newsPreference(id, true);
    m.subscribe.mockRejectedValueOnce(new Error("offline"));
    await expect(newsPreference(id, false)).rejects.toThrow();
    expect(await newsPreference(id)).toBe(false);
  });
});
