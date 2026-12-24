import type { ReactNode } from "react";

import { HeroBackdrop } from "@/components/landing/HeroBackdrop";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { SiteHeader } from "@/components/landing/SiteHeader";

export function AccountShell({
  eyebrow,
  title,
  intro,
  aside,
  wide = false,
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  intro: string;
  /** Extra content under the intro, such as reasons to register. */
  aside?: ReactNode;
  /** A full-width page (the signed-in profile) instead of a form beside the heading. */
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <SiteHeader />
      {wide ? (
        <main className="flex-1 pt-16">
          <div className="relative isolate overflow-hidden bg-hero">
            <HeroBackdrop />
            <div className="mx-auto max-w-7xl px-5 py-10 sm:py-14">
              <p className="eyebrow text-xs text-primary">{eyebrow}</p>
              <h1 className="display mt-3 text-4xl sm:text-6xl">{title}</h1>
              <p className="mt-4 max-w-xl text-lg text-foreground/85">{intro}</p>
            </div>
          </div>
          <div className="mx-auto max-w-7xl px-5 py-10 sm:py-14">{children}</div>
        </main>
      ) : (
        <main className="relative isolate flex-1 overflow-hidden bg-hero pt-16">
          <HeroBackdrop />
          <div className="mx-auto grid w-full max-w-7xl gap-10 px-5 py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:items-center lg:gap-20 lg:py-20">
            <div>
              <p className="eyebrow text-xs text-primary">{eyebrow}</p>
              <h1 className="display mt-4 text-5xl sm:text-6xl lg:text-7xl">{title}</h1>
              <p className="mt-5 max-w-md text-lg text-foreground/85">{intro}</p>
              {aside}
            </div>
            <section className="border border-foreground/15 bg-background p-6 shadow-[var(--shadow-glow)] sm:p-8">{children}</section>
          </div>
        </main>
      )}
      <SiteFooter />
    </div>
  );
}
