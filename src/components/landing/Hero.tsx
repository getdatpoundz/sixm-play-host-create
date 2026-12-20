import { ArrowDown } from "lucide-react";

import { DiscordButton, DownloadButton, ReleaseMeta } from "@/components/landing/Buttons";
import { HeroBackdrop } from "@/components/landing/HeroBackdrop";

export function Hero() {
  return (
    <section className="relative isolate flex min-h-svh flex-col overflow-hidden">
      <HeroBackdrop />
      <div className="hero-fade absolute inset-0 -z-10" />
      <div className="absolute inset-0 -z-10 bg-background/60 md:hidden" />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-48 bg-linear-to-t from-background to-transparent" />

      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-5 pb-28 pt-28">
        <p className="eyebrow inline-flex w-fit items-center gap-2.5 border border-primary/50 bg-background/70 px-3 py-1.5 text-xs text-primary backdrop-blur-sm">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" aria-hidden="true" />
          Public Alpha 0.15.0
        </p>
        <h1 className="display mt-6 max-w-4xl text-6xl sm:text-7xl lg:text-8xl xl:text-9xl">
          The next generation of <span className="text-primary">GTA VI</span> multiplayer.
        </h1>
        <p className="mt-7 max-w-xl text-lg text-foreground/85 sm:text-xl">
          Play with friends, build your own community and create unique multiplayer experiences.
          Discover the future of community-driven GTA VI multiplayer with SIXM.
        </p>
        <div className="mt-9 flex flex-wrap gap-3">
          <DownloadButton describedBy="hero-release" />
          <DiscordButton />
        </div>
        <ReleaseMeta id="hero-release" className="mt-4 text-foreground/70" />
      </div>

      <a
        href="#how-it-works"
        className="eyebrow absolute bottom-7 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2 text-xs text-foreground/70 transition-colors hover:text-primary"
      >
        Scroll
        <ArrowDown className="h-4 w-4 motion-safe:animate-bounce" aria-hidden="true" />
      </a>
    </section>
  );
}
