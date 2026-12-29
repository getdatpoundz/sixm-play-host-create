import type { User } from "@supabase/supabase-js";
import { Link } from "@tanstack/react-router";
import { ChevronRight, Loader2, LogOut } from "lucide-react";
import { useState } from "react";

import { useAuth } from "@/components/account/AuthProvider";
import { DiscordConnection } from "@/components/account/DiscordConnection";
import { Notice } from "@/components/account/Fields";
import { ProfileEditor } from "@/components/account/ProfileEditor";
import { outlineButton } from "@/components/marketplace/styles";
import { useBetaState } from "@/components/tester/useBetaState";
import { authErrorMessage } from "@/lib/account";
import { canDownloadBuild, type TesterState } from "@/lib/tester";
import { cn } from "@/lib/utils";

const row =
  "flex items-center justify-between gap-4 border-t border-border py-5 transition-colors hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";

function betaStatus(state: TesterState | undefined): string {
  if (!state) return "See your status";
  if (canDownloadBuild(state.access)) return "Your build is ready";
  if (state.access === "revoked" || !state.tickets) return "See your status";
  if (state.tickets.selected) return "You were selected";
  if (!state.tickets.complete) return "Finish your signup";
  return `${state.tickets.tickets.toLocaleString("en-GB")} ${state.tickets.tickets === 1 ? "ticket" : "tickets"} in the draw`;
}

export function AccountPanel({ user }: { user: User }) {
  const { signOut, isAdmin } = useAuth();
  const beta = useBetaState(user.id);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSignOut() {
    setBusy(true);
    setError(null);
    try {
      await signOut();
    } catch (failure) {
      setError(authErrorMessage(failure));
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6">
      <section aria-label="Profile">
        <ProfileEditor user={user} />
      </section>
      <section aria-labelledby="account-discord" className="grid gap-3 border-t border-border pt-6">
        <h2 id="account-discord" className="font-semibold">Discord</h2>
        <DiscordConnection userId={user.id} returnPath="/account" />
      </section>
      <div>
        <Link to="/tester" className={row}>
          <span>
            <span className="block font-semibold">SIXM beta</span>
            <span className="mt-1 block text-sm text-muted-foreground">{betaStatus(beta.data)}</span>
          </span>
          <ChevronRight className="size-5 shrink-0" aria-hidden="true" />
        </Link>
        {isAdmin ? (
          <Link to="/admin" className={cn(row, "font-semibold")}>
            Site management (Admin)
            <ChevronRight className="size-5 shrink-0" aria-hidden="true" />
          </Link>
        ) : null}
        <div className="border-t border-border pt-6">
          {error ? <Notice tone="error">{error}</Notice> : null}
          <button type="button" onClick={handleSignOut} disabled={busy} className={cn(outlineButton, "w-full")}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <LogOut className="h-4 w-4" aria-hidden="true" />}
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}
