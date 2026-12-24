import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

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

        </div>
        <div className="mx-auto flex w-full max-w-xl flex-col items-center lg:px-6">
          <DownloadButton size="xl" describedBy="hero-release" className="w-full border-2 border-download-outline bg-surface/70 text-foreground" />
          <Link
            to="/server-hosting"
            className="eyebrow mt-5 inline-flex items-center justify-center gap-2 border border-foreground/30 px-6 py-4 text-base text-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            Create your own server
            <ArrowUpRight aria-hidden="true" className="h-5 w-5" />
          </Link>
          <ReleaseMeta id="hero-release" className="mt-5 text-center text-foreground/65" />
          <Link
            to="/tester"
            className="eyebrow mt-4 text-xs text-foreground/70 underline underline-offset-4 transition-colors hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            Tester access
          </Link>
        </div>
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
