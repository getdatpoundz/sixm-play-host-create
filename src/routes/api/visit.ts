import { createFileRoute } from "@tanstack/react-router";

import { recordVisit } from "@/lib/activity.server";

/** Anonymous reports from open pages of the published site. It never returns data. */
export const Route = createFileRoute("/api/visit")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => new Response(null, { status: await recordVisit(request), headers: { "Cache-Control": "no-store" } }),
    },
  },
});
