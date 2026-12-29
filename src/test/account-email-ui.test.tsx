import type { User } from "@supabase/supabase-js";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { EmailPreferences } from "@/components/account/EmailPreferences";
import { useWelcomeEmail } from "@/components/account/useWelcomeEmail";

const mail = vi.hoisted(() => ({
  welcomeAfterConfirmation: vi.fn(),
  getNewsPreference: vi.fn(),
  setNewsPreference: vi.fn(),
}));
vi.mock("@/lib/account-mail.functions", () => mail);
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));

let client: QueryClient;
beforeEach(() => {
  vi.resetAllMocks();
  mail.getNewsPreference.mockResolvedValue(false);
  mail.setNewsPreference.mockImplementation(async ({ data }) => data);
  mail.welcomeAfterConfirmation.mockResolvedValue(null);
  client = new QueryClient();
});

afterEach(() => {
  cleanup();
  client.clear();
});

function Account({ user }: { user: User | null }) {
  useWelcomeEmail(user);
  return user ? <EmailPreferences userId={user.id} /> : null;
}

function view(user: Partial<User> | null) {
  return (
    <QueryClientProvider client={client}>
      <Account user={user as User | null} />
    </QueryClientProvider>
  );
}

describe("account emails", () => {
  it("only requests a receipt for a newly confirmed session and deduplicates refreshes", async () => {
    const { rerender } = render(view(null));
    rerender(view({ id: "new" }));
    rerender(view({ id: "old", email_confirmed_at: "2021-01-01T00:00:00Z" }));
    const current = { id: "new", email_confirmed_at: new Date().toISOString() };
    rerender(
      view({ ...current, id: "done", app_metadata: { sixm_welcome: { acceptedAt: "earlier" } } }),
    );
    await waitFor(() => expect(screen.getByRole("checkbox")).toBeEnabled());
    expect(mail.welcomeAfterConfirmation).not.toHaveBeenCalled();
    rerender(view(current));
    await waitFor(() => expect(mail.welcomeAfterConfirmation).toHaveBeenCalledTimes(1));
    rerender(view(null));
    rerender(view(current));
    await waitFor(() => expect(screen.getByRole("checkbox")).toBeEnabled());
    expect(mail.welcomeAfterConfirmation).toHaveBeenCalledTimes(1);
    expect(mail.setNewsPreference).not.toHaveBeenCalled();
  });

  it("starts unchecked and sends only the chosen boolean for both changes", async () => {
    render(view({ id: "account" }));
    const box = screen.getByRole("checkbox", { name: /news and event updates/i });
    await waitFor(() => expect(box).toBeEnabled());
    expect(box).not.toBeChecked();
    fireEvent.click(box);
    await screen.findByText("Subscribed.");
    expect(box).toBeChecked();
    fireEvent.click(box);
    await screen.findByText("Unsubscribed.");
    expect(box).not.toBeChecked();
    expect(mail.setNewsPreference.mock.calls).toEqual([[{ data: true }], [{ data: false }]]);
    expect(mail.welcomeAfterConfirmation).not.toHaveBeenCalled();
  });

  it("shows a failed write without claiming success or exposing provider details", async () => {
    mail.setNewsPreference.mockRejectedValueOnce(new Error("provider details"));
    render(view({ id: "account" }));
    const box = screen.getByRole("checkbox");
    await waitFor(() => expect(box).toBeEnabled());
    fireEvent.click(box);
    expect(await screen.findByRole("alert")).toHaveTextContent(/try again/i);
    expect(box).not.toBeChecked();
    expect(screen.queryByText(/provider details/)).not.toBeInTheDocument();
  });

  it("can reload just the email setting if the first read fails", async () => {
    mail.getNewsPreference.mockRejectedValueOnce(new Error("offline")).mockResolvedValue(true);
    render(view({ id: "account" }));
    const reload = await screen.findByRole("button", { name: "Reload email preferences" });
    expect(screen.getByRole("checkbox")).toBeDisabled();
    fireEvent.click(reload);
    await waitFor(() => expect(screen.getByRole("checkbox")).toBeChecked());
    expect(mail.setNewsPreference).not.toHaveBeenCalled();
  });

  it("does not offer a live preference toggle on preview hosts", async () => {
    mail.getNewsPreference.mockResolvedValue(null);
    render(view({ id: "account" }));
    await screen.findByText(/available on joinsixm.com/);
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
  });
});
