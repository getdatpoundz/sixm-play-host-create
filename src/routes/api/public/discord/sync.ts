import { createFileRoute } from "@tanstack/react-router";

import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { syncDiscord } from "@/lib/discord.server";

/** Hourly: older memberships and role changes that Discord has not confirmed. */
export const Route = createFileRoute("/api/public/discord/sync")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async ({ request }) => {
        const refused = await authenticateCronRequest(request);
        if (refused) return refused;
        try {
          return Response.json(await syncDiscord(), { headers: { "Cache-Control": "no-store" } });
        } catch {
          return new Response("Discord check failed.", { status: 503 });
        }
      },
    },
  },
});
