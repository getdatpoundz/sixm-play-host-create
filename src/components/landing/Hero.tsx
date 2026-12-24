import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

import launcherScreenshot from "@/assets/sixm-launcher-screenshot.png.asset.json";
import { DiscordButton, DownloadButton, RegistrationButton, ReleaseMeta } from "@/components/landing/Buttons";
import { HeroBackdrop } from "@/components/landing/HeroBackdrop";

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="relative isolate overflow-hidden bg-hero pt-16">
      <HeroBackdrop />
      <div className="mx-auto grid max-w-[88rem] gap-12 px-5 py-14 sm:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-center lg:gap-14 lg:py-24">
        <div className="max-w-xl">
          <p className="eyebrow text-primary">Independent GTA VI multiplayer</p>
          <h1 id="hero-title" className="display mt-4 text-5xl sm:text-6xl xl:text-7xl">
            GTA VI multiplayer, built around your <span className="text-primary">community</span>.
          </h1>
          <p className="mt-6 max-w-lg text-lg text-foreground/85">
            SIXM is an independent GTA 6 multiplayer platform for players, server owners and
            creators. Register now while we prepare public multiplayer access.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <RegistrationButton />
            <DiscordButton />
          </div>
          <p className="mt-4 text-sm font-semibold text-foreground">Be one of the first to get early access.</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-foreground/15 pt-6">
            <DownloadButton size="sm" describedBy="hero-release" className="border-download-outline/70 text-foreground/75" />
            <Link
              to="/server-hosting"
              className="eyebrow inline-flex items-center gap-2 text-sm text-foreground transition-colors hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              Create your own server
              <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
            </Link>
            <Link
              to="/tester"
              className="eyebrow text-xs text-foreground/70 underline underline-offset-4 transition-colors hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              Tester access
            </Link>
          </div>
          <ReleaseMeta id="hero-release" className="mt-3 text-foreground/65" />
        </div>
        <a
          href="#launcher"
          aria-label="See the SIXM launcher"
          className="group relative block min-w-0 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring lg:-mr-24 xl:-mr-32"
        >
          <div className="border border-foreground/20 bg-surface shadow-[var(--shadow-glow)] transition-transform duration-300 group-hover:-translate-y-1 motion-reduce:transition-none motion-reduce:group-hover:translate-y-0">
            <div className="flex items-center gap-2 border-b border-foreground/15 px-4 py-2.5">
              <span className="h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
              <p className="eyebrow text-xs text-foreground/80">SIXM Launcher</p>
            </div>
            <img
              src={launcherScreenshot.url}
              alt="The SIXM launcher's Play screen with the official Free Roam server and a Join button."
              width={1026}
              height={622}
              fetchPriority="high"
              className="block h-auto w-full"
            />
          </div>
        </a>
      </div>
      <div className="bg-surface">
        <ul className="mx-auto grid max-w-[88rem] gap-x-8 gap-y-3 px-5 py-5 sm:grid-cols-3">
          {[
            ["Ready", "Windows launcher", true],
            ["In development", "Multiplayer networking", false],
            ["Later", "Public servers", false],
          ].map(([status, label, done]) => (
            <li key={String(label)} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
              <span className={done ? "h-2.5 w-2.5 rounded-full bg-primary" : "h-2.5 w-2.5 rounded-full border border-foreground/50"} aria-hidden="true" />
              <p className="text-sm text-foreground/85">
                <span className="eyebrow mr-2 text-xs text-primary">{status}</span>
                {label}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
