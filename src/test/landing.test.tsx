import { cleanup, render, screen } from "@testing-library/react";
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Route as homeRoute } from "@/routes/index";
import { Hero } from "@/components/landing/Hero";
import { LauncherShowcase } from "@/components/landing/LauncherShowcase";

const auth = vi.hoisted(() => ({ status: "signedOut", isAdmin: false }));
vi.mock("@/components/account/AuthProvider", () => ({ useAuth: () => auth }));

vi.mock("@/components/account/useProfile", () => ({
  useProfile: () => ({}),
  useAvatarUrl: () => null,
}));

afterEach(cleanup);

async function renderLanding(status: "signedIn" | "signedOut", isAdmin = false, component = Hero) {
  auth.status = status;
  auth.isAdmin = isAdmin;
  const router = createRouter({
    routeTree: createRootRoute({ component, staticData: { sitemap: false } }),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  render(<RouterProvider router={router} />);
  await screen.findByRole("heading", { level: 1 });
}

describe("SIXM landing actions", () => {
  it("sends visitors to registration and beta information without exposing hosting", async () => {
    await renderLanding("signedOut");
    expect(screen.getByRole("link", { name: "Create account" })).toHaveAttribute(
      "href",
      "/account?mode=signup",
    );
    expect(screen.getByRole("link", { name: "Beta details" })).toHaveAttribute("href", "/tester");
    expect(screen.queryByRole("link", { name: /host a server/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /download/i })).not.toBeInTheDocument();
  });

  it("takes members to their existing account", async () => {
    await renderLanding("signedIn");
    expect(screen.queryByRole("link", { name: /host a server/i })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Your account" })).toHaveAttribute("href", "/account");
  });

  it("labels the hosting link for administrators", async () => {
    await renderLanding("signedIn", true);
    expect(screen.getByRole("link", { name: "Host a server (admin)" })).toHaveAttribute(
      "href",
      "/server-hosting",
    );
  });

  it.each([false, true])(
    "applies the same hosting visibility throughout the home page (admin %s)",
    async (isAdmin) => {
      const Home = homeRoute.options.component!;
      await renderLanding("signedIn", isAdmin, () => <Home />);
      const restricted = document.querySelectorAll(
        'a[href="/server-hosting"], a[href="/fivem-import"], a[href$="#fivem-import"], a[href$="#server-owners"]',
      );
      if (!isAdmin) {
        expect(restricted).toHaveLength(0);
        expect(document.body).not.toHaveTextContent(/\(admin\)|host a server|fiveM migration/i);
      } else {
        expect(restricted.length).toBeGreaterThan(5);
        for (const link of restricted) expect(link).toHaveTextContent(/\(admin\)/);
        expect(screen.getByRole("button", { name: "Can I host a server? (admin)" })).toBeVisible();
        expect(
          screen.getByRole("heading", { name: "Self-hosting and FiveM migration (admin)" }),
        ).toBeVisible();
      }
    },
  );

  it("explains the unavailable download next to the launcher preview", () => {
    render(<LauncherShowcase />);
    const download = screen.getByRole("button", { name: "Download soon" });
    expect(download).toBeDisabled();
    expect(download).toHaveAccessibleDescription("Public downloads open with public servers");
  });
});
