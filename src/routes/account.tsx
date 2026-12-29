import type { User } from "@supabase/supabase-js";
import { createFileRoute, Navigate } from "@tanstack/react-router";

import { AccountPanel } from "@/components/account/AccountPanel";
import { AccountShell } from "@/components/account/AccountShell";
import { AuthForms } from "@/components/account/AuthForms";
import { useAuth } from "@/components/account/AuthProvider";
import { LoadingPanel } from "@/components/account/Fields";
import { pageHead } from "@/lib/seo";
import { TesterPanel } from "@/components/tester/TesterPanel";
import { useBetaState } from "@/components/tester/useBetaState";
import { discordOutcome, type DiscordOutcome } from "@/lib/discord";
import { cleanInviteCode } from "@/lib/tester";

const title = "SIXM Account — Sign In or Register for GTA 6 Multiplayer";
const description =
  "Sign in or register a free SIXM account with your email and password. One account for joinsixm.com and the SIXM launcher for GTA 6 (GTA VI) multiplayer.";

export const Route = createFileRoute("/account")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { mode?: "signup" | "forgot"; next?: "tester"; invite?: string; discord?: DiscordOutcome } => {
    const mode = search["mode"];
    const discord = discordOutcome(search["discord"]);
    const invite = cleanInviteCode(search["invite"]);
    // "next" only ever names a fixed page of this site, never a free address.
    return {
      ...(mode === "signup" || mode === "forgot" ? { mode } : {}),
      ...(search["next"] === "tester" ? { next: "tester" as const } : {}),
      ...(invite ? { invite } : {}),
      ...(discord ? { discord } : {}),
    };
  },
  staticData: { sitemap: false },
  head: () => pageHead({ title, description, path: "/account" }),
  component: AccountPage,
});

function AccountPage() {
  const { mode, next: rawNext, invite: rawInvite } = Route.useSearch();
  // Unknown address values can reach the page unchanged, so both are checked again here.
  const next = rawNext === "tester" ? rawNext : undefined;
  const invite = cleanInviteCode(rawInvite) ?? undefined;
  const { status, user } = useAuth();

  if (user) return <SignedIn user={user} />;

  return (
    <AccountShell
      title={mode === "signup" ? "Sign up for the SIXM beta" : mode === "forgot" ? "Account recovery" : "Sign in to SIXM"}
      intro={
        mode === "signup"
          ? "Create your account to enter the early beta draw. Everyone will get access to the beta later on; a ticket does not guarantee an early spot."
          : mode === "forgot"
            ? "Get back into your SIXM account."
            : "Manage your profile and check your beta tickets."
      }
    >
      {status === "loading" ? (
        <LoadingPanel label="Checking your session" />
      ) : (
        <AuthForms mode={mode ?? "signin"} next={next} invite={invite} />
      )}
    </AccountShell>
  );
}

function SignedIn({ user }: { user: User }) {
  const { discord } = Route.useSearch();
  const { data, isPending } = useBetaState(user.id);
  // Only new accounts have welcome steps, and the last one never sends anyone back.
  if (data?.onboarding && data.onboarding.step < 3) return <Navigate to="/welcome" search={discord ? { discord } : {}} replace />;

  return (
    <AccountShell title="Your SIXM account" intro="Your beta access and profile, all in one place." wide>
      {isPending ? (
        <LoadingPanel label="Loading your account" />
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <section aria-label="SIXM beta" className="grid min-w-0 gap-6">
            <TesterPanel userId={user.id} />
          </section>
          <section aria-labelledby="account-title" className="min-w-0 rounded-md border border-border bg-card p-5 sm:p-6">
            <h2 id="account-title" className="display mb-6 text-2xl">Your account</h2>
            <AccountPanel user={user} />
          </section>
        </div>
      )}
    </AccountShell>
  );
}
