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
import { canDownloadBuild } from "@/lib/tester";
import { cn } from "@/lib/utils";

const row =
  "flex items-center justify-between gap-4 border-t border-border py-5 transition-colors hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";

export function AccountPanel({ user }: { user: User }) {
  const { signOut, isAdmin } = useAuth();
  const beta = useBetaState(user.id);
  const tickets = beta.data?.tickets;
  const discordInSteps = Boolean(beta.data && !canDownloadBuild(beta.data.access) && beta.data.access !== "revoked" && tickets && !tickets.selected && !tickets.complete && !tickets.needsName && tickets.needsDiscord);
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
      {!discordInSteps ? <section aria-labelledby="account-discord" className="grid gap-3 border-t border-border pt-6">
        <h2 id="account-discord" className="font-semibold">Discord</h2>
        <DiscordConnection userId={user.id} returnPath="/account" />
      </section> : null}
      <div>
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
