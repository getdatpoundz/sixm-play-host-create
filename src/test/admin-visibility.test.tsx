import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AuthProvider } from "@/components/account/AuthProvider";
import { RequireAdmin } from "@/components/account/RequireAdmin";
import { visibleDocumentation } from "@/lib/documentation";

const mocks = vi.hoisted(() => ({ role: vi.fn(), session: vi.fn() }));
vi.mock("@tanstack/react-router", () => ({
  useRouter: () => ({}),
  Navigate: ({ to }: { to: string }) => <span>Redirect to {to}</span>,
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: { onAuthStateChange: mocks.session },
    from: () => ({ select: () => ({ eq: mocks.role }) }),
  },
}));

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
});

function openPage(userId: string | null, admin: boolean, error = false) {
  mocks.session.mockImplementation((listen) => {
    listen("INITIAL_SESSION", userId ? { user: { id: userId } } : null);
    return { data: { subscription: { unsubscribe: vi.fn() } } };
  });
  const filter = vi.fn().mockResolvedValue({
    data: admin ? [{ role: "admin" }] : [],
    error: error ? new Error("Role unavailable") : null,
  });
  mocks.role.mockReturnValue({ eq: filter });
  const mount = vi.fn();
  function Tools() {
    mount();
    return <p>Restricted tools</p>;
  }
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AuthProvider>
        <RequireAdmin>
          <Tools />
        </RequireAdmin>
      </AuthProvider>
    </QueryClientProvider>,
  );
  return { mount, filter };
}

describe("Admin page visibility", () => {
  it("does not query roles or mount restricted content for visitors", async () => {
    const { mount } = openPage(null, false);
    await screen.findByText("Redirect to /");
    expect(mocks.role).not.toHaveBeenCalled();
    expect(mount).not.toHaveBeenCalled();
  });

  it("keeps the page hidden for ordinary accounts", async () => {
    const { mount } = openPage("member", false);
    await screen.findByText("Redirect to /");
    expect(mount).not.toHaveBeenCalled();
  });

  it("keeps the page hidden when the role lookup fails", async () => {
    const { mount } = openPage("member", true, true);
    await screen.findByText("Redirect to /");
    expect(mount).not.toHaveBeenCalled();
  });

  it("waits for the signed-in account's own admin role before mounting", async () => {
    const { mount, filter } = openPage("staff", true);
    expect(mount).not.toHaveBeenCalled();
    await screen.findByText("Restricted tools");
    expect(mocks.role).toHaveBeenCalledWith("user_id", "staff");
    expect(filter).toHaveBeenCalledWith("role", "admin");
  });

  it("keeps hosting topics separate and labelled in the paused documentation", () => {
    const topics = (admin: boolean) =>
      visibleDocumentation(admin).flatMap((group) => [...group.topics]);
    const publicTopics = topics(false).map((topic) => topic.slug);
    expect(publicTopics).toContain("join-server");
    expect(publicTopics).toContain("publish-script");
    const privateTopics = topics(true).filter((topic) => !publicTopics.includes(topic.slug));
    expect(privateTopics.map((topic) => topic.slug)).toEqual([
      "create-server",
      "fivem-import",
      "server-agent",
      "networking",
    ]);
    for (const topic of privateTopics) expect(topic.title).toMatch(/\(admin\)$/);
  });
});
