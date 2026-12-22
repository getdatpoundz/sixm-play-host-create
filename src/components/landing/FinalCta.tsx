import { Link } from "@tanstack/react-router";

import { DiscordButton, DownloadButton, RegistrationButton, ReleaseMeta } from "@/components/landing/Buttons";

export function FinalCta() {
  return (
    <section className="px-5 pb-5" aria-labelledby="final-cta-title">
      <div className="relative isolate mx-auto max-w-[88rem] overflow-hidden bg-primary text-primary-foreground">
        <span
          aria-hidden="true"
          className="display pointer-events-none absolute -bottom-14 -right-4 -z-10 text-[15rem] leading-none text-primary-foreground/8 sm:text-[22rem]"
        >
          SIXM
        </span>
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-10 sm:py-28">
          <p className="eyebrow">Early access</p>
          <h2 id="final-cta-title" className="display mt-5 max-w-4xl text-6xl sm:text-8xl">
            Be one of the first in.
          </h2>
          <p className="mt-6 max-w-xl text-lg text-primary-foreground/80 sm:text-xl">
            Register now to be one of the first to get early access when public servers and launcher downloads open. The launcher is ready; follow networking progress on Discord.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <RegistrationButton tone="inverse" />
            <DiscordButton tone="inverse" />
          </div>
          <div className="mt-7 flex flex-wrap items-center gap-4">
            <DownloadButton size="sm" tone="inverse" describedBy="final-release" />
            <ReleaseMeta id="final-release" className="text-primary-foreground/70" />
            <Link
              to="/tester"
              className="eyebrow text-xs text-primary-foreground underline underline-offset-4 transition-opacity hover:opacity-70 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-foreground"
            >
              Tester access
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
