import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { isSitemapRouteIncluded } from "@/lib/sitemap";
import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("keeps restricted pages out of the public sitemap", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    for (const url of [
      "/server-hosting",
      "/fivem-import",
      "/servers/create",
      "/dashboard",
      "/dashboard/servers",
      "/admin",
      "/marketplace/review",
    ]) {
      const match = router.matchRoutes(url).at(-1);
      expect(match?.routeId).not.toBe(rootRouteId);
      expect(isSitemapRouteIncluded(router.routesById[match!.routeId])).toBe(false);
    }
    expect(isSitemapRouteIncluded(router.routesById["/"])).toBe(true);
  });

  it.each(["/docs", "/marketplace/", "/marketplace/$slug", "/servers/", "/servers/$slug"] as const)(
    "excludes the upcoming section %s from the sitemap",
    (id) => {
      const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
      expect(router.routesById[id]).toBeDefined();
      expect(isSitemapRouteIncluded(router.routesById[id])).toBe(false);
    },
  );

  it("matches the dashboard pages", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(router.matchRoutes("/dashboard").at(-1)?.routeId).toBe("/dashboard/");
    expect(router.matchRoutes("/dashboard/servers").at(-1)?.routeId).toBe("/dashboard/servers/");
    expect(router.matchRoutes("/dashboard/servers/abc").at(-1)?.routeId).toBe(
      "/dashboard/servers/$serverId",
    );
  });

  it.each([
    "/account",
    "/reset-password",
    "/marketplace/publish",
    "/marketplace/dashboard",
    "/marketplace/review",
    "/admin",
    "/tester",
    "/servers/create",
    "/fivem-import",
  ])("matches a page for %s", (path) => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(router.matchRoutes(path).at(-1)?.routeId).toBe(path);
  });
});
