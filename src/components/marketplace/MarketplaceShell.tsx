import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { useAuth } from "@/components/account/AuthProvider";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { supabase } from "@/integrations/supabase/client";

/** Shows the Review tab only. Every admin action is checked again on the server. */
export function useIsAdmin(): boolean {
  const { user } = useAuth();
  const { data } = useQuery({
    queryKey: ["marketplace", "is-admin", user?.id ?? null],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data: rows } = await supabase.from("user_roles").select("role").eq("role", "admin");
      return Boolean(rows?.length);
    },
  });
  return data === true;
}

const tab =
  "eyebrow shrink-0 border-b-2 border-transparent px-1 py-3 text-xs text-foreground/70 transition-colors hover:text-foreground data-[status=active]:border-primary data-[status=active]:text-primary";

export function MarketplaceShell({ children }: { children: ReactNode }) {
  const { status } = useAuth();
  const admin = useIsAdmin();
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <SiteHeader />
      <div className="border-b border-border bg-surface pt-16">
        <nav aria-label="Marketplace" className="mx-auto flex max-w-7xl items-center gap-6 overflow-x-auto px-5">
          <span className="eyebrow hidden shrink-0 border-r border-border py-3 pr-6 text-xs text-muted-foreground sm:inline">Script Marketplace</span>
          <Link to="/marketplace" activeOptions={{ exact: true, includeSearch: false }} className={tab}>
            Browse
          </Link>
          <Link to="/marketplace/publish" className={tab}>
            Publish a script
          </Link>
          {status === "signedIn" ? (
            <Link to="/marketplace/dashboard" className={tab}>
              My scripts
            </Link>
          ) : null}
          {admin ? (
            <Link to="/marketplace/review" className={tab}>
              Review
            </Link>
          ) : null}
          {admin ? (
            <Link to="/admin" className={tab}>
              Admin
            </Link>
          ) : null}
        </nav>
      </div>
      <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-10 sm:py-14">{children}</main>
      <SiteFooter note="Scripts are made by independent creators and reviewed by SIXM before they are listed. A review is not a security or compatibility guarantee." />
    </div>
  );
}

export function PageHeading({ eyebrow, title, children }: { eyebrow: string; title: string; children?: ReactNode }) {
  return (
    <div className="max-w-3xl">
      <p className="eyebrow text-xs text-primary">{eyebrow}</p>
      <h1 className="display mt-3 text-5xl sm:text-6xl">{title}</h1>
      {children ? <p className="mt-4 text-lg text-muted-foreground">{children}</p> : null}
    </div>
  );
}
