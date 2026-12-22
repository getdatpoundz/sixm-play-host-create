import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

import { DiscordButton, DownloadButton, RegistrationButton, ReleaseMeta } from "@/components/landing/Buttons";
import { HeroBackdrop } from "@/components/landing/HeroBackdrop";

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="px-4 pb-6 pt-20 sm:px-6 sm:pt-24">
      <div className="relative isolate mx-auto max-w-[88rem] overflow-hidden bg-hero">
        <HeroBackdrop />
        <div className="relative mx-auto flex max-w-7xl flex-col gap-8 px-6 py-12 sm:px-12 sm:py-12 lg:flex-row lg:items-center lg:justify-between lg:gap-12 lg:px-20 lg:py-14">
          <div className="max-w-2xl">
            <p className="eyebrow text-primary">SIXM / Built for what comes next</p>
            <h1 id="hero-title" className="display mt-4 text-5xl sm:text-7xl lg:text-[5rem] xl:text-[5.5rem]">
              The next generation of <span className="text-primary">GTA VI</span> multiplayer.
            </h1>
            <p className="mt-5 max-w-lg text-base text-foreground/80 sm:text-lg">
              An independent GTA 6 multiplayer platform for players, server owners and creators.
              Register now while we prepare public multiplayer access.
            </p>
            <p className="mt-6 max-w-lg border-l-2 border-primary pl-4 text-lg font-semibold text-foreground sm:text-xl">
              Be one of the first to get early access.
            </p>
            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <RegistrationButton />
              <DiscordButton />
            </div>
          </div>
          <div className="flex flex-col items-start gap-3 lg:shrink-0 lg:items-center lg:text-center">
            <DownloadButton
              size="xl"
              describedBy="hero-release"
              className="w-full border-2 border-download-outline bg-hero/85 text-foreground/75 sm:w-auto"
            />
            <Link
              to="/server-hosting"
              className="eyebrow inline-flex items-center justify-center gap-2 border border-foreground/35 px-5 py-3 text-sm text-foreground transition-colors hover:border-foreground hover:bg-foreground/5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              Create your own server
              <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
            </Link>
            <ReleaseMeta id="hero-release" className="max-w-sm" />
            <Link
              to="/tester"
              className="eyebrow text-xs text-foreground/70 underline underline-offset-4 transition-colors hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              Tester access
            </Link>
          </div>
        </div>
        <div className="relative mx-auto flex max-w-7xl flex-wrap gap-x-8 gap-y-2 border-t border-foreground/15 px-6 py-4 font-mono text-xs text-foreground/75 sm:px-12 lg:px-20">
          <span className="text-primary">Windows launcher ready</span>
          <span>Multiplayer in development</span>
          <span>Public servers coming later</span>
        </div>
      </div>
    </section>
  );
}
