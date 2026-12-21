import { createFileRoute } from "@tanstack/react-router";

import { AccountPanel } from "@/components/account/AccountPanel";
import { AccountShell } from "@/components/account/AccountShell";
import { AuthForms } from "@/components/account/AuthForms";
import { useAuth } from "@/components/account/AuthProvider";
import { LoadingPanel } from "@/components/account/Fields";
import { pageHead } from "@/lib/seo";

const title = "SIXM Account — Sign In or Register for GTA 6 Multiplayer";
const description =
  "Sign in or register a free SIXM account with your email and password. One account for joinsixm.com and the SIXM launcher for GTA 6 (GTA VI) multiplayer.";

export const Route = createFileRoute("/account")({
  validateSearch: (search: Record<string, unknown>): { mode?: "signup" | "forgot" } => {
    const mode = search["mode"];
    return mode === "signup" || mode === "forgot" ? { mode } : {};
  },
  staticData: { sitemap: false },
  head: () => pageHead({ title, description, path: "/account" }),
  component: AccountPage,
});

function AccountPage() {
  const { mode } = Route.useSearch();
  const { status, user } = useAuth();

  return (
    <AccountShell
      eyebrow="SIXM account"
      title={
        <>
          One account for <span className="text-primary">SIXM</span>.
        </>
      }
      intro={
        user
          ? "You are signed in on this device."
          : mode === "signup"
            ? "Register now to be one of the first to get early access when public servers and launcher downloads open."
            : "Sign in with your email and password, or create an account in a minute."
      }
    >
      {status === "loading" ? (
        <LoadingPanel label="Checking your session" />
      ) : user ? (
        <AccountPanel user={user} />
      ) : (
        <AuthForms mode={mode ?? "signin"} />
      )}
    </AccountShell>
  );
}
