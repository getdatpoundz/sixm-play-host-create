import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { SiteFooter } from "@/components/landing/SiteFooter";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { tabClass } from "@/components/marketplace/styles";

export function AdminShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <SiteHeader />
      <div className="border-b border-border bg-surface pt-16">
        <nav aria-label="Admin" className="site-width flex items-center gap-5 overflow-x-auto">
          <span className="hidden shrink-0 border-r border-border pr-5 text-sm text-muted-foreground sm:inline">
            Admin
          </span>
          <Link
            to="/admin"
            activeOptions={{ exact: true, includeSearch: false }}
            className={tabClass}
          >
            Signups (Admin)
          </Link>
          <Link to="/admin/activity" className={tabClass}>
            Live and activity (Admin)
          </Link>
          <Link to="/admin/partners" className={tabClass}>
            Partnerships (Admin)
          </Link>
          <Link to="/marketplace/review" className={tabClass}>
            Review scripts (Admin)
          </Link>
        </nav>
      </div>
      <main className="site-width flex-1 py-10 sm:py-12">{children}</main>
      <SiteFooter />
    </div>
  );
}
