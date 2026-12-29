import type { ReactNode } from "react";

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
          <div className="border-b border-border bg-surface">
            <div className="site-width py-10">
              <p className="marker text-sm text-secondary-text">{eyebrow}</p>
              <h1 className="display mt-3 text-4xl">{title}</h1>
              <p className="mt-3 max-w-xl text-secondary-text">{intro}</p>
            </div>
          </div>
          <div className="site-width py-10">{children}</div>
        </main>
      ) : (
        <main className="flex flex-1 items-center pt-16">
          <div className="mx-auto grid w-full max-w-6xl gap-6 px-5 py-10 sm:px-8 sm:py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,28rem)] lg:gap-x-16 lg:py-20">
            <div className={aside ? "self-end" : "self-center lg:row-span-2"}>
              <p className="marker text-sm text-secondary-text">{eyebrow}</p>
              <h1 className="headline mt-3 text-4xl sm:text-6xl">{title}</h1>
              <p className="mt-4 max-w-md text-lg text-secondary-text">{intro}</p>
            </div>
            <section className="min-w-0 self-center border border-border bg-card p-5 sm:p-8 lg:col-start-2 lg:row-start-1 lg:row-span-2">
              {children}
            </section>
            {aside}
          </div>
        </main>
      )}
      <SiteFooter />
    </div>
  );
}
