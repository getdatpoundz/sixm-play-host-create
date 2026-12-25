import { createFileRoute } from "@tanstack/react-router";

import { handleAgentRequest } from "@/lib/agent.server";

// Called by a SIXM server's agent, not by the website. The handler verifies the license or session itself.
async function serve(request: Request, action: string): Promise<Response> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    return await handleAgentRequest(request, action, async (fn, args) => {
      const { data, error } = await supabaseAdmin.rpc(fn as never, args as never);
      return { data, error };
    });
  } catch {
    return new Response(JSON.stringify({ ok: false, error: "unavailable" }), {
      status: 503,
      headers: { "content-type": "application/json", "cache-control": "no-store" },
    });
  }
}

export const Route = createFileRoute("/api/public/sixm-agent/v1/$action")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      GET: ({ request, params }) => serve(request, params.action),
      POST: ({ request, params }) => serve(request, params.action),
    },
  },
});
