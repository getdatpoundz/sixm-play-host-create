import type { User } from "@supabase/supabase-js";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, BadgeCheck, FlaskConical, Loader2, LogOut, Package, ShieldCheck } from "lucide-react";
import { useState, type ReactNode } from "react";

import { useAuth } from "@/components/account/AuthProvider";
import { Notice } from "@/components/account/Fields";
import { ProfileEditor } from "@/components/account/ProfileEditor";
import { DiscordConnection } from "@/components/account/DiscordConnection";
import { DiscordButton, DownloadButton, ReleaseMeta } from "@/components/landing/Buttons";
import { useIsAdmin } from "@/components/marketplace/MarketplaceShell";
import { authErrorMessage } from "@/lib/account";

const cardLink =
  "eyebrow inline-flex items-center justify-between gap-2 border border-foreground/30 px-4 py-3 text-sm text-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";

function Card({ icon, title, text, children }: { icon: ReactNode; title: string; text: string; children: ReactNode }) {
  return (
    <section className="border border-border bg-card p-6">
      <div className="flex items-center gap-3 text-primary">
        {icon}
        <h2 className="display text-2xl text-foreground">{title}</h2>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">{text}</p>
      <div className="mt-5 grid gap-2">{children}</div>
    </section>
  );
}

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
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start">
      <section aria-label="Profile" className="border border-border bg-card p-6 sm:p-8">
        <ProfileEditor user={user} />
        <p className="mt-6 inline-flex items-center gap-2 border-t border-border pt-6 text-sm text-primary">
          <BadgeCheck className="h-4 w-4" aria-hidden="true" />
          Email confirmed
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          One SIXM account for joinsixm.com and the SIXM launcher, with the same email and password.
        </p>
        <div className="mt-6"><DiscordConnection userId={user.id} returnPath="/account" /></div>
      </section>

      <div className="grid gap-4">
        <Card
          icon={<Package className="h-5 w-5" aria-hidden="true" />}
          title="Script Marketplace"
          text="Your published scripts and the ones you have downloaded."
        >
          <Link to="/marketplace/dashboard" className={cardLink}>
            My scripts & library <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link to="/marketplace" className={cardLink}>
            Browse scripts <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Card>

        <Card
          icon={<FlaskConical className="h-5 w-5" aria-hidden="true" />}
          title="Launcher"
          text="Public downloads open with the public servers. Five invited accounts with confirmed email and verified Discord membership give you a chance at the private beta."
        >
          <DownloadButton size="sm" className="w-full" describedBy="account-release" />
          <ReleaseMeta id="account-release" />
          <Link to="/tester" className={cardLink}>
            Beta access <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Card>

        {admin ? (
          <Card
            icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />}
            title="Admin"
            text="Signups, accounts, beta access and script review."
          >
            <Link
              to="/admin"
              className="eyebrow inline-flex items-center justify-center bg-primary px-4 py-3 text-sm text-primary-foreground transition-colors hover:bg-foreground hover:text-background focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              Admin panel
            </Link>
          </Card>
        ) : null}

        <section className="grid gap-3 border border-border bg-surface p-6">
          <p className="text-sm text-muted-foreground">Follow development and meet the community on Discord.</p>
          <DiscordButton size="sm" className="w-full" />
          {error ? <Notice tone="error">{error}</Notice> : null}
          <button
            type="button"
            onClick={handleSignOut}
            disabled={busy}
            className="eyebrow inline-flex w-full items-center justify-center gap-2 border border-foreground/30 px-4 py-3 text-sm text-foreground transition-colors hover:border-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-70"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <LogOut className="h-4 w-4" aria-hidden="true" />
            )}
            Sign out
          </button>
        </section>
      </div>
    </div>
  );
}
