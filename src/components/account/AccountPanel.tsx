import type { User } from "@supabase/supabase-js";
import { Link } from "@tanstack/react-router";
import { BadgeCheck, LogOut, Loader2 } from "lucide-react";
import { useState } from "react";

import { useAuth } from "@/components/account/AuthProvider";
import { Notice } from "@/components/account/Fields";
import { useIsAdmin } from "@/components/marketplace/MarketplaceShell";
import { DownloadButton, ReleaseMeta } from "@/components/landing/Buttons";
import { authErrorMessage } from "@/lib/account";

export function AccountPanel({ user }: { user: User }) {
  const { signOut } = useAuth();
  const admin = useIsAdmin();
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
      <div>
        <p className="eyebrow text-xs text-muted-foreground">Signed in as</p>
        <p className="mt-2 break-all text-xl font-medium">{user.email}</p>
        <p className="mt-3 inline-flex items-center gap-2 text-sm text-primary">
          <BadgeCheck className="h-4 w-4" aria-hidden="true" />
          Email confirmed
        </p>
      </div>
      <p className="border-t border-border pt-6 text-sm text-muted-foreground">
        This is your SIXM account. Sign-in from the SIXM launcher is planned for an upcoming
        release and will use the same email and password.
      </p>
      <div className="grid gap-3 border-t border-border pt-6">
        <p className="eyebrow text-xs text-muted-foreground">Script Marketplace</p>
        <div className="grid gap-2 sm:grid-cols-2">
          <Link
            to="/marketplace/dashboard"
            className="eyebrow inline-flex items-center justify-center border border-foreground/40 px-4 py-3 text-sm text-foreground transition-colors hover:border-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            My scripts & library
          </Link>
          <Link
            to="/marketplace"
            className="eyebrow inline-flex items-center justify-center border border-foreground/40 px-4 py-3 text-sm text-foreground transition-colors hover:border-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            Browse scripts
          </Link>
        </div>
      </div>
      {admin ? (
        <Link
          to="/admin"
          className="eyebrow inline-flex items-center justify-center bg-primary px-4 py-3 text-sm text-primary-foreground transition-colors hover:bg-foreground hover:text-background focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          Admin panel
        </Link>
      ) : null}
      <div className="grid gap-3">
        <DownloadButton className="w-full" describedBy="account-release" />
        <ReleaseMeta id="account-release" />
        <Link
          to="/tester"
          className="eyebrow inline-flex items-center justify-center border border-foreground/40 px-4 py-3 text-sm text-foreground transition-colors hover:border-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          Tester access
        </Link>
      </div>
      {error ? <Notice tone="error">{error}</Notice> : null}
      <button
        type="button"
        onClick={handleSignOut}
        disabled={busy}
        className="eyebrow inline-flex w-full items-center justify-center gap-2 border border-foreground/40 px-7 py-4 text-base text-foreground transition-colors hover:border-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-70"
      >
        {busy ? (
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
        ) : (
          <LogOut className="h-5 w-5" aria-hidden="true" />
        )}
        Sign out
      </button>
    </div>
  );
}
