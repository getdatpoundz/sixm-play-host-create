import { Navigate, createFileRoute } from "@tanstack/react-router";
import { Check } from "lucide-react";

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

const reasons = [
  ["First in line.", "Registered accounts get early access first when public servers and downloads open."],
  ["Your own profile.", "Pick the name and picture that will represent you in the SIXM launcher."],
  ["Free scripts.", "Download approved community scripts and publish your own."],
] as const;

export const Route = createFileRoute("/account")({
  validateSearch: (search: Record<string, unknown>): { mode?: "signup" | "forgot"; next?: "tester"; invite?: string } => {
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
  const { mode, next, invite: rawInvite } = Route.useSearch();
  // Unknown address values can reach the page unchanged, so the code is checked again here.
  const invite = cleanInviteCode(rawInvite) ?? undefined;
  const { status, user } = useAuth();

  if (user && next === "tester") return <Navigate to="/tester" replace />;

  if (user) {
    return (
      <AccountShell
        wide
        eyebrow="SIXM account"
        title={
          <>
            Your <span className="text-primary">profile</span>.
          </>
        }
        intro="Your name and picture for SIXM, plus everything tied to your account."
      >
        <AccountPanel user={user} />
      </AccountShell>
    );
  }

  return (
    <AccountShell
      eyebrow="SIXM account"
      title={
        <>
          One account for <span className="text-primary">SIXM</span>.
        </>
      }
      intro={
        mode === "signup"
          ? "Create and confirm your account to get one ticket in the private beta draw. Public servers and launcher downloads are not open yet."
          : next === "tester"
            ? "Sign in or create an account to see your beta tickets."
            : "Sign in with your email and password, or create an account in a minute."
      }
      aside={
        <ul className="mt-8 grid max-w-md gap-4">
          {reasons.map(([title, text]) => (
            <li key={title} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
              <Check className="mt-1 h-4 w-4 text-primary" aria-hidden="true" />
              <p className="text-foreground/85">
                <span className="font-semibold text-foreground">{title}</span> {text}
              </p>
            </li>
          ))}
        </ul>
      }
    >
      {status === "loading" ? <LoadingPanel label="Checking your session" /> : <AuthForms mode={mode ?? "signin"} next={next} invite={invite} />}
    </AccountShell>
  );
}
