import type { User } from "@supabase/supabase-js";
import { Link, useLocation } from "@tanstack/react-router";
import { ChevronDown, ChevronRight, Loader2, LogOut, Settings2 } from "lucide-react";
import { useState } from "react";

import { useAuth } from "@/components/account/AuthProvider";
import { DiscordConnection } from "@/components/account/DiscordConnection";
import { Notice } from "@/components/account/Fields";
import { ProfileEditor } from "@/components/account/ProfileEditor";
import { outlineButton } from "@/components/marketplace/styles";
import { TesterPanel } from "@/components/tester/TesterPanel";
import { useBetaState } from "@/components/tester/useBetaState";
import { supabase } from "@/integrations/supabase/client";
import { authErrorMessage, authRedirectBase } from "@/lib/account";
import { canDownloadBuild } from "@/lib/tester";
import { cn } from "@/lib/utils";

export function AccountPanel({ user }: { user: User }) {
  const { signOut, isAdmin } = useAuth();
  const beta = useBetaState(user.id);
  const discordReturn = new URLSearchParams(useLocation().searchStr).has("discord");
  const [settingsOpen, setSettingsOpen] = useState<boolean>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // A field that's already part of signup should have just one editor on the page.
  const state = beta.data;
  const steps =
    state && !beta.isError && !canDownloadBuild(state.access) && state.access !== "revoked" && !state.tickets?.selected
      ? state.tickets
      : null;
  const discordInSteps = steps?.needsDiscord && !steps.needsName;
  const open = settingsOpen ?? (discordReturn && !discordInSteps && !beta.isPending);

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
    <div className="grid min-w-0 gap-6">
      <TesterPanel userId={user.id} beta={beta} />
      <details
        className="group/settings border-t border-border pt-5"
        open={open}
        onToggle={(event) => setSettingsOpen(event.currentTarget.open)}
      >
        <summary className="flex cursor-pointer list-none items-center gap-3 font-semibold hover:text-primary focus-visible:ring-2 focus-visible:ring-ring">
          <Settings2 className="size-5 text-muted-foreground" aria-hidden="true" />
          Account settings
          <ChevronDown className="ml-auto size-5 transition-transform group-open/settings:rotate-180" aria-hidden="true" />
        </summary>
        <div className="mt-6 grid min-w-0 gap-6">
          <section aria-label="Profile">
            <ProfileEditor user={user} editName={!steps?.needsName} />
          </section>
          {open && !discordInSteps ? (
            <section aria-labelledby="account-discord" className="grid gap-3 border-t border-border pt-6">
              <h2 id="account-discord" className="font-semibold">Discord</h2>
              <DiscordConnection userId={user.id} returnPath="/account" />
            </section>
          ) : null}
          {user.email ? <PasswordReset email={user.email} /> : null}
          {error ? <Notice tone="error">{error}</Notice> : null}
          <button type="button" onClick={handleSignOut} disabled={busy} className={cn(outlineButton, "w-full")}>
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <LogOut className="size-4" aria-hidden="true" />}
            Sign out
          </button>
        </div>
      </details>
      {isAdmin ? (
        <Link to="/admin" className="flex items-center justify-between gap-4 border-t border-border pt-5 font-semibold hover:text-primary">
          Site management (Admin)
          <ChevronRight className="size-5 shrink-0" aria-hidden="true" />
        </Link>
      ) : null}
    </div>
  );
}

function PasswordReset({ email }: { email: string }) {
  const [busy, setBusy] = useState(false);
  const [requested, setRequested] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function requestReset() {
    setBusy(true);
    setError(null);
    try {
      const base = authRedirectBase(window.location.hostname, window.location.origin);
      const { error: failure } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${base}/reset-password`,
      });
      if (failure) setError(authErrorMessage(failure));
      else setRequested(true);
    } catch (failure) {
      setError(authErrorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="account-password" className="grid gap-3 border-t border-border pt-6">
      <h2 id="account-password" className="font-semibold">Change password</h2>
      {requested ? (
        <p role="status" className="break-all text-sm text-secondary-text">Check {email} for your password reset link.</p>
      ) : (
        <button type="button" className={outlineButton} onClick={requestReset} disabled={busy}>
          {busy ? "Requesting link" : "Email me a password reset link"}
        </button>
      )}
      {error ? <Notice tone="error">{error}</Notice> : null}
    </section>
  );
}
