import { DiscordButton, DownloadButton, RegistrationButton, ReleaseMeta } from "@/components/landing/Buttons";
import { HeroBackdrop } from "@/components/landing/HeroBackdrop";

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="px-4 pb-6 pt-24 sm:px-6 sm:pt-28">
      <div className="relative isolate mx-auto max-w-[88rem] overflow-hidden bg-hero">
        <HeroBackdrop />
        <div className="relative mx-auto max-w-7xl px-6 py-20 sm:px-12 sm:py-28 lg:px-20 lg:py-32">
          <p className="eyebrow text-primary">SIXM / Built for what comes next</p>
          <h1 id="hero-title" className="display mt-7 max-w-3xl text-6xl sm:text-8xl lg:text-[6.75rem]">
            The next generation of <span className="text-primary">GTA VI</span> multiplayer.
          </h1>
          <p className="mt-7 max-w-lg text-lg text-foreground/80 sm:text-xl">
            One platform for players, server owners and creators. Create your SIXM account now.
            The launcher is coming soon.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <RegistrationButton />
            <DiscordButton />
          </div>
          <div className="mt-7 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-5">
            <DownloadButton size="sm" describedBy="hero-release" />
            <ReleaseMeta id="hero-release" className="max-w-64" />
          </div>
        </div>
      </div>
    </section>
  );
}
