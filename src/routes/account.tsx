import { Navigate, createFileRoute } from "@tanstack/react-router";

import { AccountPanel } from "@/components/account/AccountPanel";
import { AccountShell } from "@/components/account/AccountShell";
import { AuthForms } from "@/components/account/AuthForms";
import { useAuth } from "@/components/account/AuthProvider";
import { LoadingPanel } from "@/components/account/Fields";
import { pageHead } from "@/lib/seo";
import { cleanInviteCode } from "@/lib/tester";

const title = "SIXM Account — Sign In or Register for GTA 6 Multiplayer";
const description =
  "Sign in or register a free SIXM account with your email and password. One account for joinsixm.com and the SIXM launcher for GTA 6 (GTA VI) multiplayer.";

export const Route = createFileRoute("/account")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { mode?: "signup" | "forgot"; next?: "tester"; invite?: string } => {
    const mode = search["mode"];
    const invite = cleanInviteCode(search["invite"]);
    // "next" only ever names a fixed page of this site, never a free address.
    return {
      ...(mode === "signup" || mode === "forgot" ? { mode } : {}),
      ...(search["next"] === "tester" ? { next: "tester" as const } : {}),
      ...(invite ? { invite } : {}),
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

  if (user && next === "tester") return <Navigate to="/tester" replace />;

  if (user) {
    return (
      <AccountShell title="Your account">
        <AccountPanel user={user} />
      </AccountShell>
    );
  }

  return (
    <AccountShell
      title={mode === "signup" ? "Sign up for the SIXM beta" : mode === "forgot" ? "Account recovery" : "Sign in to SIXM"}
      intro={
        mode === "signup"
          ? "Create your account to enter the beta draw. A ticket does not guarantee access."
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
