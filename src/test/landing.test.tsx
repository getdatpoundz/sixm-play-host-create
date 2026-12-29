import { cleanup, render, screen } from "@testing-library/react";
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { afterEach, describe, expect, it, vi } from "vitest";

import { Route as docsRoute } from "@/routes/docs";
import { Route as marketplaceRoute } from "@/routes/marketplace.index";
import { Route as serversRoute } from "@/routes/servers.index";
import { Route as hostingRoute } from "@/routes/server-hosting";
import { Route as developersRoute } from "@/routes/developers";
import { Route as downloadRoute } from "@/routes/download";
import { DISCORD_URL } from "@/lib/site";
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
  it("offers the beta draw and Discord without exposing hosting", async () => {
    await renderLanding("signedOut");
    expect(screen.getByRole("link", { name: "Sign up for beta" })).toHaveAttribute(
      "href",
      "/account?mode=signup&next=tester",
    );
    expect(screen.getByRole("link", { name: "Join Discord" })).toHaveAttribute("href", DISCORD_URL);
    expect(screen.getByRole("link", { name: "How the beta draw works" })).toHaveAttribute(
      "href",
      "/#beta",
    );
    expect(screen.getByRole("img", { name: /SIXM racing snail/ })).toBeVisible();
    expect(document.querySelector("img")).toBeNull();
    expect(screen.queryByRole("link", { name: /host a server/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /download/i })).not.toBeInTheDocument();
  });

  it("takes existing members to their beta access", async () => {
    await renderLanding("signedIn");
    expect(screen.queryByRole("link", { name: /host a server/i })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "My beta access" })).toHaveAttribute("href", "/tester");
  });

  it("labels the hosting link for administrators", async () => {
    await renderLanding("signedIn", true);
    expect(screen.getByRole("link", { name: "Host a server (Admin)" })).toHaveAttribute(
      "href",
      "/server-hosting",
    );
  });

  it.each([
    ["signedOut", false],
    ["signedIn", false],
    ["signedIn", true],
  ] as const)(
    "shows the migration preview to %s visitors, with admin tools only for admins (%s)",
    async (status, isAdmin) => {
      const Home = homeRoute.options.component!;
      await renderLanding(status, isAdmin, () => <Home />);
      expect(screen.getByRole("heading", { name: "FiveM to SIXM" })).toBeVisible();
      expect([...document.querySelectorAll("main > section")].map((section) => section.id)).toEqual([
        "", "beta", "community", "partnerships", "server-owners", "launcher", "roadmap", "faq",
      ]);
      expect(screen.getByText("Official SIXM community server")).toBeVisible();
      expect(screen.getByText("Multiplayer sync improvements")).toBeVisible();
      expect(screen.getByRole("heading", { name: "Join us on Discord for events" })).toBeVisible();
      expect(document.querySelector('a[href="/marketplace/publish"]')).toBeNull();
      expect(screen.getByRole("link", { name: /Become a partner/ })).toHaveAttribute("href", "/partners");

      const tools = document.querySelectorAll('main a[href="/server-hosting"],a[href="/fivem-import"]');
      if (isAdmin) {
        expect(screen.getByRole("link", { name: "Check your setup (Admin)" })).toHaveAttribute(
          "href",
          "/fivem-import",
        );
        for (const link of tools) expect(link).toHaveTextContent(/\(Admin\)/);
      } else {
        expect(tools).toHaveLength(0);
        expect(document.body).not.toHaveTextContent(/\(admin\)/i);
      }
    },
  );

  it.each([
    ["Documentation", docsRoute],
    ["Marketplace", marketplaceRoute],
    ["Server Browser", serversRoute],
    ["Server Hosting", hostingRoute],
    ["Developer Tools", developersRoute],
    ["Public Download", downloadRoute],
  ] as const)("shows a beta signup and Discord invite in place of %s", async (name, route) => {
    const Page = route.options.component!;
    await renderLanding("signedOut", false, () => <Page />);
    const main = screen.getByRole("main");
    expect(main).toHaveTextContent(name);
    expect(screen.getByRole("heading", { name: "Coming soon", level: 1 })).toBeVisible();
    expect(main.querySelector('a[href="/account?mode=signup&next=tester"]')).not.toBeNull();
    expect(main.querySelector('a[href="' + DISCORD_URL + '"]')).not.toBeNull();
  });

  it("explains the unavailable download next to the launcher preview", async () => {
    await renderLanding("signedOut", false, () => (
      <>
        <h1>Preview</h1>
        <LauncherShowcase />
      </>
    ));
    const download = screen.getByRole("button", { name: "Download soon" });
    expect(download).toBeDisabled();
    expect(download).toHaveAccessibleDescription("Public downloads open with public servers");
  });
});
