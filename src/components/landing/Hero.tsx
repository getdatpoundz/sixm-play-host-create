import { DiscordButton, DownloadButton, RegistrationButton, ReleaseMeta } from "@/components/landing/Buttons";
import { HeroBackdrop } from "@/components/landing/HeroBackdrop";

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="px-4 pb-6 pt-24 sm:px-6 sm:pt-28">
      <div className="relative isolate mx-auto max-w-[88rem] overflow-hidden bg-hero">
        <HeroBackdrop />
        <div className="relative mx-auto flex max-w-7xl flex-col gap-10 px-6 py-20 sm:px-12 sm:py-28 lg:flex-row lg:items-end lg:justify-between lg:gap-12 lg:px-20 lg:py-32">
          <div className="max-w-3xl">
            <p className="eyebrow text-primary">SIXM / Built for what comes next</p>
            <h1 id="hero-title" className="display mt-7 text-6xl sm:text-8xl lg:text-[6.75rem]">
              The next generation of <span className="text-primary">GTA VI</span> multiplayer.
            </h1>
            <p className="mt-7 max-w-lg text-lg text-foreground/80 sm:text-xl">
              SIXM is an independent multiplayer platform for GTA 6. The launcher is ready. We’re now refining multiplayer networking to keep player movement
              and shared gameplay in sync across clients and hosted servers. Public servers and
              launcher downloads come next.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <RegistrationButton />
              <DiscordButton />
            </div>
          </div>
          <div className="flex flex-col items-start gap-3 lg:shrink-0 lg:items-end lg:text-right">
            <DownloadButton
              size="xl"
              describedBy="hero-release"
              className="w-full border-foreground/35 bg-hero/85 text-foreground/75 sm:w-auto"
            />
            <ReleaseMeta id="hero-release" className="max-w-80" />
          </div>
        </div>
      </div>
    </section>
  );
}
