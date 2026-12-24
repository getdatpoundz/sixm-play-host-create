import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { SiteFooter } from "@/components/landing/SiteFooter";
import { SiteHeader } from "@/components/landing/SiteHeader";

const tab =
  "eyebrow shrink-0 border-b-2 border-transparent px-1 py-3 text-xs text-foreground/70 transition-colors hover:text-foreground data-[status=active]:border-primary data-[status=active]:text-primary";

export function AdminShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <SiteHeader />
      <div className="border-b border-border bg-surface pt-16">
        <nav aria-label="Admin" className="mx-auto flex max-w-7xl items-center gap-6 overflow-x-auto px-5">
          <span className="eyebrow hidden shrink-0 border-r border-border py-3 pr-6 text-xs text-muted-foreground sm:inline">Admin</span>
          <Link to="/admin" activeOptions={{ exact: true, includeSearch: false }} className={tab}>
            Signups
          </Link>
          <Link to="/marketplace/review" className={tab}>
            Review scripts
          </Link>
        </nav>
      </div>
      <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-10 sm:py-14">{children}</main>
      <SiteFooter />
    </div>
  );
}
