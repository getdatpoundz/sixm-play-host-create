import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ state: vi.fn(), start: vi.fn(), check: vi.fn(), disconnect: vi.fn(), navigate: vi.fn(), search: "" }));
vi.mock("@/lib/discord.functions", () => ({ getDiscordState: m.state, startDiscord: m.start, checkDiscord: m.check, disconnectDiscord: m.disconnect }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@tanstack/react-router", () => ({ useLocation: () => ({ searchStr: m.search }), useNavigate: () => m.navigate }));
vi.mock("@/components/landing/Buttons", () => ({ DiscordIcon: () => null }));

import { DiscordJoin } from "@/components/account/DiscordJoin";
import { DiscordPanel } from "@/components/account/DiscordPanel";
import { DISCORD_OUTCOMES } from "@/lib/discord";

const state = (linked: boolean, member: boolean, extra = {}) => ({ configured: true, joins: true, linked, name: linked ? "arya" : null, member, role: "none", checkedAt: null, ...extra });
const wrap = (node: React.ReactNode) => render(<QueryClientProvider client={new QueryClient()}>{node}</QueryClientProvider>);
const join = () => wrap(<DiscordJoin userId="u1" returnPath="/welcome" />);
const panel = (hasBonus = true) => wrap(<DiscordPanel userId="u1" hasBonus={hasBonus} />);
const button = (name: string) => screen.findByRole("button", { name });

beforeEach(() => {
  vi.clearAllMocks();
  m.search = "";
  m.disconnect.mockResolvedValue({ ok: true });
});
afterEach(cleanup);

describe("connecting Discord", () => {
  it.each([["Connect Discord", "connect"], ["Join Discord", "join"]])("offers %s on its own and returns to the page it started from", async (name, mode) => {
    m.state.mockResolvedValue(state(false, false));
    m.start.mockResolvedValue({ ok: false, error: "Try again." });
    join();
    fireEvent.click(await button(name));
    expect(await screen.findByRole("alert")).toHaveTextContent("Try again.");
    expect(m.start).toHaveBeenCalledExactlyOnceWith({ data: { returnPath: "/welcome", mode } });
  });
  it("offers only joining next, names the account and lets a connected member change it", async () => {
    m.state.mockResolvedValue(state(true, false));
    join();
    expect(await button("Join Discord")).toBeEnabled();
    expect(screen.queryByRole("button", { name: "Connect Discord" })).not.toBeInTheDocument();
    expect(await button("Check again")).toBeEnabled();
    expect(screen.getByText("arya")).toBeInTheDocument();
    m.start.mockResolvedValue({ ok: false, error: "Try again." });
    fireEvent.click(await button("Change Discord account"));
    await waitFor(() => expect(m.start).toHaveBeenCalledWith({ data: { returnPath: "/welcome", mode: "connect" } }));
    expect(m.disconnect).not.toHaveBeenCalled();
  });
  it("checks membership when the member comes back from Discord, but not over and over", async () => {
    m.state.mockResolvedValue(state(true, false));
    m.check.mockResolvedValue({ ok: false, error: "Not in the server yet." });
    join();
    await button("Check again");
    fireEvent(document, new Event("visibilitychange"));
    expect(await screen.findByRole("alert")).toHaveTextContent("Not in the server yet.");
    fireEvent(document, new Event("visibilitychange"));
    expect(m.check).toHaveBeenCalledOnce();
  });
  it("opens the invite instead of joining without the bot", async () => {
    m.state.mockResolvedValue(state(false, false, { joins: false, role: "unavailable" }));
    join();
    expect(await button("Connect Discord")).toBeEnabled();
    expect(screen.getByRole("link", { name: "Join Discord" })).toBeInTheDocument();
    cleanup();
    m.state.mockResolvedValue(state(true, false, { joins: false, role: "unavailable" }));
    join();
    expect(await screen.findByRole("link", { name: "Join Discord" })).toBeInTheDocument();
    expect(await button("Check again")).toBeEnabled();
  });
  it("gives every outcome its own message and clears it on the next action", async () => {
    m.state.mockResolvedValue(state(true, false));
    const texts = new Set<string>();
    for (const outcome of DISCORD_OUTCOMES) {
      m.search = `?discord=${outcome}`;
      join();
      await button("Check again");
      texts.add((screen.queryByRole("alert") ?? screen.getByRole("status")).textContent ?? "");
      cleanup();
    }
    expect(texts.size).toBe(DISCORD_OUTCOMES.length);
    m.check.mockResolvedValue({ ok: true });
    join();
    fireEvent.click(await button("Check again"));
    await waitFor(() => expect(m.navigate).toHaveBeenCalledWith({ to: "/welcome", search: {}, replace: true }));
  });
});

describe("the connection on the account page", () => {
  it.each([true, false])("disconnects only after a confirmation (member: %s)", async (member) => {
    m.state.mockResolvedValueOnce(state(true, member)).mockResolvedValue(state(false, false));
    panel(member);
    fireEvent.click(await button("Disconnect"));
    const dialog = screen.getByRole("alertdialog", { name: "Disconnect Discord?" });
    expect(dialog).toHaveTextContent("Your signup ticket stays.");
    expect(/bonus/.test(dialog.textContent ?? "")).toBe(member);
    fireEvent.click(within(dialog).getByRole("button", { name: "Keep connected" }));
    expect(m.disconnect).not.toHaveBeenCalled();
    fireEvent.click(await button("Disconnect"));
    fireEvent.click(await button("Disconnect Discord"));
    expect(await screen.findByText("Not connected")).toBeInTheDocument();
    expect(m.disconnect).toHaveBeenCalledOnce();
  });
  it("updates when a check finds that the member left", async () => {
    m.state.mockResolvedValueOnce(state(true, true)).mockResolvedValue(state(true, false));
    m.check.mockResolvedValue({ ok: false, error: "Not in the server yet." });
    panel();
    fireEvent.click(await button("Check again"));
    expect(await screen.findByRole("alert")).toHaveTextContent("Not in the server yet.");
    expect(screen.queryByText("In the SIXM server")).not.toBeInTheDocument();
  });
  it("shows which account is connected and changes it without disconnecting", async () => {
    m.state.mockResolvedValue(state(true, true));
    m.start.mockResolvedValue({ ok: false, error: "Try again." });
    panel();
    expect(await screen.findByText("arya")).toBeInTheDocument();
    fireEvent.click(await button("Change Discord account"));
    await waitFor(() => expect(m.start).toHaveBeenCalledWith({ data: { returnPath: "/account", mode: "connect" } }));
    expect(m.disconnect).not.toHaveBeenCalled();
  });
  it("tells a confirmed role from a waiting one", async () => {
    m.state.mockResolvedValue(state(true, true, { role: "pending" }));
    panel();
    expect(await screen.findByText(/on its way/)).toBeInTheDocument();
    cleanup();
    m.state.mockResolvedValue(state(true, true, { role: "verified" }));
    panel();
    expect(await screen.findByText("SIXM Verified role")).toBeInTheDocument();
  });
});
