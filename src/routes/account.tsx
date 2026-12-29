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
  ["Beta draw", "Each confirmed account gets one ticket. Access isn’t guaranteed."],
  ["Launcher profile", "Choose the name and picture your friends will see."],
  ["Community events", "Join the SIXM Discord for event and playtest announcements."],
] as const;

const betaReasons = [
  ["One base ticket.", "Each eligible confirmed account gets one ticket in the private beta draw."],
  ["Not guaranteed access.", "Winners are drawn at random and the SIXM team makes the final decision."],
  ["Early software.", "Approved testers get an alpha build, so expect unfinished features."],
] as const;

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
      <AccountShell
        wide
        eyebrow="SIXM account"
        title="Your profile"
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
        mode === "signup"
          ? next === "tester"
            ? "Sign up for the SIXM beta"
            : "Create your SIXM account"
          : mode === "forgot"
            ? "Account recovery"
            : "Sign in to SIXM"
      }
      intro={
        mode === "forgot"
          ? "Request a password reset link for the email you registered with SIXM."
          : mode === "signup"
            ? "Create and confirm your account to get one base ticket in the private beta draw. A ticket does not guarantee access. Public servers and launcher downloads are not open yet."
            : next === "tester"
              ? "Sign in or create an account to see your private beta tickets. A ticket does not guarantee access."
              : "Manage your profile and check your beta tickets."
      }
      aside={
        <ul className="grid max-w-md gap-4 border-t border-border pt-6">
          {(next === "tester" ? betaReasons : reasons).map(([title, text]) => (
            <li key={title} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
              <Check className="mt-1 h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <p className="text-secondary-text">
                <span className="font-semibold text-foreground">{title}</span> · {text}
              </p>
            </li>
          ))}
        </ul>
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
