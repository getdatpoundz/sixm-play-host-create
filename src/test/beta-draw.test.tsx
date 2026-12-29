import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ isAdmin: vi.fn(), rpc: vi.fn(), recheck: vi.fn(), get: vi.fn(), refresh: vi.fn(), run: vi.fn(), discord: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { rpc: m.rpc } }));
vi.mock("@/lib/marketplace.server", () => ({ isAdmin: m.isAdmin }));
vi.mock("@/lib/discord.server", () => ({ recheckForDraw: m.recheck }));
vi.mock("@/lib/tester.functions", () => ({ getBetaDraw: m.get, refreshBetaDraw: m.refresh, runBetaDraw: m.run, startSignupRules: vi.fn(), getTesterDownload: vi.fn(), getTesterState: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@tanstack/react-router", () => ({ Link: ({ children }: { children: unknown }) => <a href="#x">{children as string}</a> }));
vi.mock("@/components/account/DiscordConnection", () => ({ DiscordConnection: () => <p>Discord step</p> }));
vi.mock("@/components/account/useDiscordState", () => ({ useDiscordState: m.discord }));
vi.mock("@/lib/profile.functions", () => ({ saveProfileName: vi.fn() }));
vi.mock("@/components/account/AuthProvider", () => ({ useAuth: vi.fn() }));

import { BetaDraw } from "@/components/admin/BetaDraw";
import { BetaAccess } from "@/components/tester/TesterPanel";
import type { Caller } from "@/lib/marketplace.server";
import type { TesterState } from "@/lib/tester";
import { drawInput, parseWinnerCount } from "@/lib/tester-draw";
import { getDraw, refreshDraw, runDraw, startSignupRules } from "@/lib/tester-draw.server";

const caller = { userId: "00000000-0000-4000-8000-000000000001" } as Caller;
const requestId = "00000000-0000-4000-8000-000000000002";
const draw = { id: requestId, admin: "admin@example.test", created_at: "2026-12-28T10:00:00Z", entrants: 8, tickets: 147,
  winners: [{ user_id: "w", email: "winner@example.test", tickets: 6, ticket_number: 12, round_tickets: 147, status: "pending" }] };

const discord = (linked: boolean, member: boolean) => m.discord.mockReturnValue({ isPending: false, data: { configured: true, linked, member, checkedAt: null } });

beforeEach(() => {
  Object.values(m).forEach((mock) => mock.mockReset());
  discord(true, true);
});
afterEach(cleanup);

describe("beta draw on the server", () => {
  it("does nothing for an account that is not an admin", async () => {
    m.isAdmin.mockResolvedValue(false);
    expect(await getDraw(caller)).toBeNull();
    expect((await refreshDraw(caller)).ok).toBe(false);
    expect((await runDraw(caller, { winners: 1, requestId })).ok).toBe(false);
    expect((await startSignupRules(caller)).ok).toBe(false);
    expect(m.rpc).not.toHaveBeenCalled();
    expect(m.recheck).not.toHaveBeenCalled();
  });
  it("draws as the verified admin and explains a refusal", async () => {
    m.isAdmin.mockResolvedValue(true);
    m.rpc.mockResolvedValueOnce({ data: { ok: true, draw }, error: null }).mockResolvedValueOnce({ data: { ok: false, error: "too_many" }, error: null });
    expect(await runDraw(caller, { winners: 1, requestId })).toEqual({ ok: true, draw });
    expect(m.rpc).toHaveBeenCalledWith("beta_draw_run", { _admin: caller.userId, _winners: 1, _request: requestId });
    expect(await runDraw(caller, { winners: 9, requestId })).toMatchObject({ ok: false, error: expect.stringContaining("Nothing was drawn") });
  });
  it("accepts only a bounded winner count and a request ID", () => {
    expect(drawInput.safeParse({ winners: 1, requestId }).success).toBe(true);
    for (const winners of [0, 101, 1.5]) expect(drawInput.safeParse({ winners, requestId }).success).toBe(false);
    expect(drawInput.safeParse({ winners: 1, requestId, admin: "x" }).success).toBe(false);
    expect([parseWinnerCount("3", 8), parseWinnerCount("9", 8), parseWinnerCount("0", 8), parseWinnerCount("1e1", 80)]).toEqual([3, null, null, null]);
  });
});

describe("admin draw screen", () => {
  function open() {
    m.get.mockResolvedValue({ entrants: 8, tickets: 147, checks_due: 12, rules_started_at: null, draws: [] });
    m.refresh.mockResolvedValueOnce({ ok: true, checked: 10, unanswered: 1 }).mockResolvedValueOnce({ ok: true, checked: 2, unanswered: 0 }).mockResolvedValue({ ok: true, checked: 0, unanswered: 0 });
    render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><BetaDraw /></QueryClientProvider>);
  }
  it("checks every older referral, then waits for a confirmation; cancelling draws nothing", async () => {
    open();
    const prepare = screen.getByRole("button", { name: "Prepare draw (Admin)" });
    await waitFor(() => expect(prepare).toBeEnabled());
    fireEvent.click(prepare);
    const dialog = await screen.findByRole("alertdialog", { name: "Draw 1 person now?" });
    expect(m.refresh).toHaveBeenCalledTimes(3);
    expect(dialog).toHaveTextContent("8 entrants · 147 tickets");
    expect(dialog).toHaveTextContent("Discord did not answer for 1 membership");
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
    expect(m.run).not.toHaveBeenCalled();
  });
  it("retries a lost answer with the same request, so it cannot draw twice", async () => {
    open();
    m.run.mockRejectedValueOnce(new Error("Connection lost")).mockResolvedValueOnce({ ok: true, draw });
    const prepare = screen.getByRole("button", { name: "Prepare draw (Admin)" });
    await waitFor(() => expect(prepare).toBeEnabled());
    fireEvent.click(prepare);
    fireEvent.click(await screen.findByRole("button", { name: "Run the draw (Admin)" }));
    await screen.findByText("Connection lost");
    fireEvent.click(screen.getByRole("button", { name: "Run the draw (Admin)" }));
    await screen.findByText(/Draw complete: 1 person selected/);
    expect(m.run.mock.calls[0]).toEqual(m.run.mock.calls[1]);
  });
});

describe("what an account sees", () => {
  const show = (access: TesterState["access"], qualified: number, extra = {}) =>
    render(<QueryClientProvider client={new QueryClient()}><BetaAccess userId="u1" data={{ access, fileReady: true, release: null,
      tickets: { code: "ABCDEFGH", tickets: 1 + qualified, qualified, awaitingDiscord: 0, awaitingEmail: 0, complete: true, needsName: false, needsDiscord: false, entered: true, selected: false, ...extra } }} /></QueryClientProvider>);

  it("enters an account with no referrals, with its link and pending signups apart", () => {
    show("none", 0, { awaitingDiscord: 2 });
    expect(screen.getByRole("heading", { name: "You're in the draw" })).toBeInTheDocument();
    expect(screen.getByTestId("ticket-total")).toHaveTextContent(/^1$/);
    expect(screen.getByLabelText("Your invite link")).toHaveValue("https://joinsixm.com/account?mode=signup&invite=ABCDEFGH");
    expect(screen.getByTestId("pending-referrals")).toHaveTextContent("2 signups need to connect Discord");
    expect(screen.getByTestId("milestone-status")).toHaveTextContent("Next goal: 1 invite. 1 to go.");
  });
  it("keeps the link for pending and selected accounts without offering the build", () => {
    show("pending", 6);
    expect(screen.getByText(/earlier beta request is still waiting/)).toBeInTheDocument();
    expect(screen.getByLabelText("Your invite link")).toBeInTheDocument();
    cleanup();
    show("pending", 6, { selected: true, entered: false });
    expect(screen.getByRole("heading", { name: "You were selected" })).toBeInTheDocument();
    expect(screen.getByLabelText("Your invite link")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Download for Windows/ })).not.toBeInTheDocument();
  });
  it("opens only the next unfinished step for a new signup and shows no ticket", () => {
    show("none", 0, { tickets: 0, entered: false, complete: false, needsName: true, needsDiscord: true });
    expect(screen.getByRole("heading", { name: "Finish your signup" })).toBeInTheDocument();
    expect(screen.getByLabelText("Display name")).toBeInTheDocument();
    expect(screen.queryByText("Discord step")).not.toBeInTheDocument();
    cleanup();
    show("none", 0, { tickets: 0, entered: false, complete: false, needsDiscord: true });
    expect(screen.getByText("Discord step")).toBeInTheDocument();
    expect(screen.getByTestId("ticket-total")).toHaveTextContent(/^0$/);
    expect(screen.getByTestId("ticket-breakdown")).toHaveTextContent("Your tickets count once your signup is complete.");
    expect(screen.getByLabelText("Your invite link")).toBeInTheDocument();
  });
  it("shows access as granted only for approved accounts, never for draw entry or selection", () => {
    const cases = [["none", {}, "Not granted"], ["pending", { selected: true, entered: false }, "Not granted"], ["approved", {}, "Granted"], ["revoked", {}, "Not approved"]] as const;
    for (const [access, extra, text] of cases) {
      show(access, 0, extra);
      expect(within(screen.getByTestId("beta-status")).getByText("Access").nextElementSibling).toHaveTextContent(new RegExp(`^${text}$`));
      cleanup();
    }
  });
  it("tells not connected, connected and server member apart", () => {
    for (const [linked, member, text] of [[false, false, "Not connected"], [true, false, "Connected, not in the server"], [true, true, "In the SIXM server"]] as const) {
      discord(linked, member);
      show("none", 0);
      expect(within(screen.getByTestId("beta-status")).getByText(text)).toBeInTheDocument();
      cleanup();
    }
  });
  it("reminds an earlier account without taking its ticket", () => {
    show("none", 0, { needsDiscord: true });
    expect(screen.getByTestId("ticket-total")).toHaveTextContent(/^1$/);
    expect(screen.getByText("Reminder: connect Discord")).toBeInTheDocument();
  });
  it("counts on past the last milestone", () => {
    show("none", 73);
    expect(screen.getByTestId("ticket-total")).toHaveTextContent(/^74$/);
    expect(screen.getByTestId("milestone-status")).toHaveTextContent("All goals reached. Every new invite still adds one ticket.");
  });
  it("keeps the download for approved accounts and nothing for denied ones", () => {
    show("approved", 0);
    expect(screen.getByRole("button", { name: /Download for Windows/ })).toBeEnabled();
    cleanup();
    show("revoked", 9);
    expect(screen.getByText(/not part of the draw/)).toBeInTheDocument();
    expect(screen.queryByTestId("ticket-total")).not.toBeInTheDocument();
  });
});
