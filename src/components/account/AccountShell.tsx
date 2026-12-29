import type { ReactNode } from "react";

import { SiteFooter } from "@/components/landing/SiteFooter";
import { SiteHeader } from "@/components/landing/SiteHeader";

/** One centred column: heading, a short line and one panel. */
export function AccountShell({ title, intro, children, wide = false }: { title: ReactNode; intro?: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <SiteHeader />
      <main className="flex-1 pt-16">
        <div className={`mx-auto w-full px-5 py-10 sm:py-16 ${wide ? "max-w-5xl" : "max-w-xl"}`}>
          <h1 className="headline text-4xl sm:text-5xl">{title}</h1>
          {intro ? <p className="mt-3 text-lg text-secondary-text">{intro}</p> : null}
          {wide ? <div className="mt-8">{children}</div> : <section className="mt-8 min-w-0 rounded-md border border-border bg-card p-5 sm:p-8">{children}</section>}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
