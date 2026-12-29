import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { ALL_CLOSED, FEATURES, openSitemapPaths } from "@/lib/features";
import { isSitemapRouteIncluded, sitemapStaticPaths } from "@/lib/sitemap";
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
      "/fivem-import",
      "/servers/create",
      "/dashboard",
      "/dashboard/servers",
      "/admin",
      "/marketplace/review",
      "/admin/partners",
      "/admin/activity",
      "/welcome",
    ]) {
      const match = router.matchRoutes(url).at(-1);
      expect(match?.routeId).not.toBe(rootRouteId);
      expect(isSitemapRouteIncluded(router.routesById[match!.routeId])).toBe(false);
    }
    expect(isSitemapRouteIncluded(router.routesById["/"])).toBe(true);
  });

  it("lists a feature page in the sitemap only while that feature is open", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const all = sitemapStaticPaths(router);
    const closed = openSitemapPaths(all, ALL_CLOSED);
    for (const { path } of Object.values(FEATURES)) expect(closed.join(" ") + " ").not.toContain(path + " ");
    expect(closed).toContain("/partners");
    const open = openSitemapPaths(all, { ...ALL_CLOSED, marketplace: true });
    expect(open.filter((path) => !closed.includes(path)).map((path) => path.replace(/\/$/, ""))).toEqual(["/marketplace"]);
  });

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
    "/welcome",
    "/servers/create",
    "/fivem-import",
  ])("matches a page for %s", (path) => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    expect(router.matchRoutes(path).at(-1)?.routeId).toBe(path);
  });
});
