import { createFileRoute, redirect } from "@tanstack/react-router";

import { cleanInviteCode } from "@/lib/tester";

// Bookmarks and Discord connections started before the two pages were combined.
export const Route = createFileRoute("/tester")({
  staticData: { sitemap: false },
  beforeLoad: ({ location }) => {
    const params = new URLSearchParams(location.searchStr);
    const invite = cleanInviteCode(params.get("invite"));
    const discord = params.get("discord");
    const outcome = discord && ["connected", "already-linked", "failed", "cancelled"].includes(discord);
    throw redirect({
      to: "/account",
      search: {
        ...(invite ? { mode: "signup" as const, invite } : {}),
        ...(outcome ? { discord } : {}),
        ...(params.has("error") || params.has("error_code") ? { error_code: "otp_expired" } : {}),
      },
      replace: true,
    });
  },
});
