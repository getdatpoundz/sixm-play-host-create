import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { AccountLink } from "@/components/account/AccountLink";
import { Logo } from "@/components/landing/Logo";

const tab =
  "eyebrow shrink-0 border-b-2 border-transparent px-1 py-3 text-xs text-foreground/70 transition-colors hover:text-foreground data-[status=active]:border-primary data-[status=active]:text-primary";

export function AdminShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-5">
          <div className="flex min-w-0 items-center gap-4">
            <Link to="/" aria-label="SIXM home" className="shrink-0">
              <Logo className="h-6 sm:h-7" />
            </Link>
            <span className="eyebrow hidden truncate border-l border-border pl-4 text-xs text-muted-foreground sm:inline">
              Admin
            </span>
          </div>
          <AccountLink compact />
        </div>
        <nav aria-label="Admin" className="mx-auto flex max-w-7xl gap-6 overflow-x-auto px-5">
          <Link to="/admin" activeOptions={{ exact: true, includeSearch: false }} className={tab}>
            Signups
          </Link>
          <Link to="/marketplace/review" className={tab}>
            Review scripts
          </Link>
          <Link to="/" className={tab}>
            Back to site
          </Link>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-10 sm:py-14">{children}</main>
    </div>
  );
}
