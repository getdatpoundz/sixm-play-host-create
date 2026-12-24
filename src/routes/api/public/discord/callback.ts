import { createFileRoute } from "@tanstack/react-router";

import { discordCallback } from "@/lib/discord.server";

export const Route = createFileRoute("/api/public/discord/callback")({
  staticData: { sitemap: false },
  server: { handlers: { GET: ({ request }) => discordCallback(request) } },
});