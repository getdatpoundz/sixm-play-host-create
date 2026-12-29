import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ state: vi.fn(), start: vi.fn(), check: vi.fn(), disconnect: vi.fn(), navigate: vi.fn(), search: "" }));
vi.mock("@/lib/discord.functions", () => ({ getDiscordState: m.state, startDiscord: m.start, checkDiscord: m.check, disconnectDiscord: m.disconnect }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@tanstack/react-router", () => ({ useLocation: () => ({ searchStr: m.search }), useNavigate: () => m.navigate }));
vi.mock("@/components/landing/Buttons", () => ({ DiscordButton: () => <a href="#discord">Join Discord</a> }));

import { DiscordConnection } from "@/components/account/DiscordConnection";

const state = (linked: boolean, member: boolean) => ({ configured: true, linked, member, checkedAt: null });
const open = () => render(<QueryClientProvider client={new QueryClient()}><DiscordConnection userId="u1" returnPath="/account" /></QueryClientProvider>);
const button = (name: string) => screen.findByRole("button", { name });

beforeEach(() => {
  vi.clearAllMocks();
  m.search = "";
  m.disconnect.mockResolvedValue({ ok: true });
});
afterEach(cleanup);

describe("Discord on the account page", () => {
  it.each([[true, "in the server"], [false, "connected but not in the server"]])("disconnects only after a confirmation (member: %s, %s)", async (member) => {
    m.state.mockResolvedValueOnce(state(true, member)).mockResolvedValue(state(false, false));
    open();
    fireEvent.click(await button("Disconnect"));
    const dialog = screen.getByRole("alertdialog", { name: "Disconnect Discord?" });
    expect(dialog).toHaveTextContent("same ticket back, never an extra one");
    fireEvent.click(within(dialog).getByRole("button", { name: "Keep connected" }));
    expect(m.disconnect).not.toHaveBeenCalled();
    fireEvent.click(await button("Disconnect"));
    fireEvent.click(await button("Disconnect Discord"));
    expect(await button("Connect Discord")).toBeEnabled();
    expect(m.disconnect).toHaveBeenCalledOnce();
  });

  it("updates the page when a check finds that the member left", async () => {
    m.state.mockResolvedValueOnce(state(true, true)).mockResolvedValue(state(true, false));
    m.check.mockResolvedValue({ ok: false, error: "Not in the server yet." });
    open();
    fireEvent.click(await button("Check again"));
    expect(await screen.findByRole("alert")).toHaveTextContent("Not in the server yet.");
    expect(screen.queryByText("Connected and in the SIXM server")).not.toBeInTheDocument();
  });

  it("gives every outcome its own message and clears it on the next action", async () => {
    m.state.mockResolvedValue(state(true, true));
    const texts = new Set<string>();
    for (const outcome of ["connected", "cancelled", "failed", "already-linked"]) {
      m.search = `?discord=${outcome}`;
      open();
      await button("Disconnect");
      texts.add((screen.queryByRole("alert") ?? screen.getByRole("status")).textContent ?? "");
      cleanup();
    }
    expect(texts.size).toBe(4);
    m.check.mockResolvedValue({ ok: true });
    open();
    fireEvent.click(await button("Check again"));
    await waitFor(() => expect(m.navigate).toHaveBeenCalledWith({ to: "/account", search: {}, replace: true }));
  });
});
