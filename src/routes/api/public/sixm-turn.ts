import { createFileRoute } from "@tanstack/react-router";

import { handleTurnRequest } from "@/lib/turn.server";

const UNAVAILABLE = () =>
  new Response(JSON.stringify({ error: "unavailable" }), {
    status: 503,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

// Called by the desktop launcher, not by the website. The handler verifies the caller itself.
async function serve(request: Request): Promise<Response> {
  try {
    return await handleTurnRequest(
      request,
      {
        supabaseUrl: process.env["SUPABASE_URL"],
        publishableKey: process.env["SUPABASE_PUBLISHABLE_KEY"],
        turnKeyId: process.env["TURN_KEY_ID"],
        turnKeyToken: process.env["TURN_KEY_API_TOKEN"],
      },
      (input, init) => fetch(input, init),
    );
  } catch {
    return UNAVAILABLE();
  }
}

export const Route = createFileRoute("/api/public/sixm-turn")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: ({ request }) => serve(request),
      POST: ({ request }) => serve(request),
      OPTIONS: ({ request }) => serve(request),
    },
  },
});
