import { DiscordButton, DownloadButton, RegistrationButton, ReleaseMeta } from "@/components/landing/Buttons";
import { HeroBackdrop } from "@/components/landing/HeroBackdrop";

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="px-4 pb-5 pt-24 sm:px-6 sm:pt-28">
      <div className="relative isolate mx-auto max-w-[88rem] overflow-hidden bg-hero">
        <HeroBackdrop />
        <div className="grid min-h-[42rem] lg:grid-cols-[minmax(0,1.65fr)_minmax(19rem,0.65fr)]">
          <div className="flex flex-col justify-center px-6 py-16 sm:px-12 sm:py-20 lg:px-16 xl:px-20">
            <p className="eyebrow text-primary">SIXM / Built for what comes next</p>
            <h1 id="hero-title" className="display mt-7 max-w-4xl text-6xl sm:text-8xl lg:text-[6.4rem]">
              The next generation of <span className="text-primary">GTA VI</span> multiplayer.
            </h1>
            <p className="mt-7 max-w-xl text-lg text-foreground/80 sm:text-xl">
              SIXM is an independent GTA 6 multiplayer platform. The launcher is ready; we are now
              developing synchronized multiplayer for players and hosted servers.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <RegistrationButton />
              <DiscordButton />
            </div>
          </div>

          <aside className="relative flex flex-col justify-end border-t border-foreground/10 px-6 py-9 sm:px-12 lg:border-l lg:border-t-0 lg:px-8 lg:py-12">
            <div className="mb-9">
              <p className="eyebrow text-primary">Current build</p>
              <p className="display mt-4 text-5xl">Launcher ready.</p>
              <p className="mt-3 max-w-xs text-muted-foreground">
                Multiplayer networking is in development. Public servers and downloads come next.
              </p>
            </div>
            <DownloadButton size="lg" describedBy="hero-release" className="w-full bg-hero/85" />
            <ReleaseMeta id="hero-release" className="mt-3 max-w-xs" />
          </aside>
        </div>
      </div>
    </section>
  );
}
