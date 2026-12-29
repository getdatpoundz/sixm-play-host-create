import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { useAuth } from "@/components/account/AuthProvider";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { betaSignupOnly } from "@/lib/upcoming";
import { tabClass } from "@/components/marketplace/styles";

export function MarketplaceShell({ children }: { children: ReactNode }) {
  const { status, isAdmin } = useAuth();
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <SiteHeader />
      <div className="border-b border-border bg-surface pt-16">
        <nav
          aria-label="Marketplace"
          className="site-width flex items-center gap-5 overflow-x-auto"
        >
          <span className="hidden shrink-0 border-r border-border pr-5 text-sm text-muted-foreground sm:inline">
            Script marketplace
          </span>
          {betaSignupOnly ? (
            <Link to="/marketplace" className={tabClass}>
              Marketplace · Coming soon
            </Link>
          ) : (
            <>
              <Link
                to="/marketplace"
                activeOptions={{ exact: true, includeSearch: false }}
                className={tabClass}
              >
                Browse
              </Link>
              <Link to="/marketplace/publish" className={tabClass}>
                Publish a script
              </Link>
              {status === "signedIn" ? (
                <Link to="/marketplace/dashboard" className={tabClass}>
                  My scripts
                </Link>
              ) : null}
            </>
          )}
          {isAdmin ? (
            <Link to="/marketplace/review" className={tabClass}>
              Review (admin)
            </Link>
          ) : null}
          {isAdmin ? (
            <Link to="/admin" className={tabClass}>
              Accounts (admin)
            </Link>
          ) : null}
        </nav>
      </div>
      <main className="site-width flex-1 py-10 sm:py-12">{children}</main>
      <SiteFooter note="SIXM reviews community scripts before listing them. A review is not a security or compatibility guarantee." />
    </div>
  );
}

export function PageHeading({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="max-w-3xl">
      <p className="marker text-sm text-secondary-text">{eyebrow}</p>
      <h1 className="headline mt-3 text-4xl sm:text-6xl">{title}</h1>
      {children ? <p className="mt-4 text-lg text-secondary-text">{children}</p> : null}
    </div>
  );
}
