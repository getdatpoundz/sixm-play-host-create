import { createFileRoute, redirect } from "@tanstack/react-router";

import { discordOutcome } from "@/lib/discord";
import { pageHead } from "@/lib/seo";

const title = "SIXM Early Beta Draw — Tickets and Access";
const description =
  "Every confirmed SIXM account has one ticket in the early beta draw. Invites add more. Everyone gets access to the beta later on.";

export const Route = createFileRoute("/tester")({
  staticData: { sitemap: false },
  head: () => {
    const head = pageHead({ title, description, path: "/tester" });
    return { ...head, meta: [...head.meta, { name: "robots", content: "noindex" }] };
  },
  beforeLoad: ({ location }) => {
    const params = new URLSearchParams(location.searchStr);
    const discord = discordOutcome(params.get("discord"));
    const invite = params.get("invite");
    throw redirect({ to: "/account", search: { ...(discord ? { discord } : {}), ...(invite ? { invite } : {}) }, replace: true, statusCode: 301 });
  },
});
