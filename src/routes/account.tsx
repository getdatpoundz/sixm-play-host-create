import { createFileRoute } from "@tanstack/react-router";

import { AccountPanel } from "@/components/account/AccountPanel";
import { AccountShell } from "@/components/account/AccountShell";
import { AuthForms } from "@/components/account/AuthForms";
import { useAuth } from "@/components/account/AuthProvider";
import { LoadingPanel } from "@/components/account/Fields";

const title = "Your SIXM account — sign in or create an account";
const description =
  "Sign in to your SIXM account or create one with an email and password. One account for joinsixm.com and the SIXM launcher.";

export const Route = createFileRoute("/account")({
  validateSearch: (search: Record<string, unknown>): { mode?: "signup" | "forgot" } => {
    const mode = search["mode"];
    return mode === "signup" || mode === "forgot" ? { mode } : {};
  },
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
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
