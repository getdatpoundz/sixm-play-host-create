import { createFileRoute, Navigate } from "@tanstack/react-router";

import { useAuth } from "@/components/account/AuthProvider";
import { LoadingPanel } from "@/components/account/Fields";
import { Welcome, WelcomeShell } from "@/components/welcome/Welcome";
import { discordOutcome, type DiscordOutcome } from "@/lib/discord";
import { pageHead } from "@/lib/seo";

const title = "Welcome to SIXM — Your Beta Ticket";
const description = "Your email is confirmed. See how the SIXM early beta draw works, join the community if you like and get your invite link.";

export const Route = createFileRoute("/welcome")({
  validateSearch: (search: Record<string, unknown>): { discord?: DiscordOutcome } => {
    const discord = discordOutcome(search["discord"]);
    return discord ? { discord } : {};
  },
  staticData: { sitemap: false },
  head: () => {
    const head = pageHead({ title, description, path: "/welcome" });
    return { ...head, meta: [...head.meta, { name: "robots", content: "noindex" }] };
  },
  component: WelcomePage,
});

function WelcomePage() {
  const { discord } = Route.useSearch();
  const { status, user, recovery } = useAuth();
  if (status === "loading" || recovery) return <WelcomeShell><LoadingPanel label="Checking your session" /></WelcomeShell>;
  // Signing in on another device continues here from the account page.
  if (!user) return <Navigate to="/account" replace />;
  return <Welcome userId={user.id} outcome={discord ?? null} />;
}
