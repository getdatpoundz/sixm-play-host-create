import { useAuth } from "@/components/account/AuthProvider";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

import { RegistrationButton } from "@/components/landing/Buttons";
import { HeroBackdrop } from "@/components/landing/HeroBackdrop";

const milestones = [
  ["Windows launcher", "Built"],
  ["Multiplayer networking", "In development"],
  ["Public servers and downloads", "Planned"],
] as const;

export function Hero() {
  const { isAdmin } = useAuth();
  return (
    <section aria-labelledby="hero-title" className="pt-16">
      <div className="relative isolate">
        <HeroBackdrop />
        <div className="site-width flex min-h-[min(44rem,80svh)] flex-col justify-center pt-12 pb-64 sm:pb-80 md:min-h-[clamp(32rem,72svh,48rem)] md:py-20">
          <div className="md:max-w-[52%]">
            <p className="marker text-sm font-medium text-secondary-text">SIXM · In development</p>
            <h1
              id="hero-title"
              className="headline mt-5 text-5xl sm:text-6xl md:text-[5.6vw] xl:text-[5rem]"
            >
              GTA VI multiplayer
              <br />
              with your crew
            </h1>
            <p className="mt-6 max-w-md text-lg leading-7 text-secondary-text">
              We’re building SIXM for Free Roam with friends and community-run servers. Confirm your
              account to enter the private beta draw.
            </p>
            <div className="mt-8 flex flex-col gap-3 min-[360px]:flex-row min-[360px]:flex-wrap">
              <RegistrationButton />
              <Link
                to="/tester"
                className="inline-flex min-h-12 items-center justify-center rounded-md border border-input bg-background/70 px-4 font-medium transition-colors hover:bg-card"
              >
                Beta details
              </Link>
            </div>
          </div>
        </div>
      </div>
      <div className="border-y border-border bg-surface">
        <div className="site-width flex flex-col gap-5 py-6 lg:flex-row lg:items-center lg:gap-10">
          <dl className="grid flex-1 gap-4 sm:grid-cols-3 sm:items-start sm:gap-6">
            {milestones.map(([item, state]) => (
              <div
                key={item}
                className="flex items-center justify-between gap-2 sm:grid sm:justify-start"
              >
                <dt className="text-sm text-secondary-text">{item}</dt>
                <dd
                  className={
                    state === "In development"
                      ? "marker shrink-0 text-sm font-medium"
                      : "shrink-0 text-sm font-medium"
                  }
                >
                  {state}
                </dd>
              </div>
            ))}
          </dl>
          {isAdmin ? (
            <Link
              to="/server-hosting"
              className="inline-flex items-center gap-2 border-t border-border pt-4 text-sm font-medium transition-colors hover:text-primary lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10"
            >
              Host a server (admin) <ArrowUpRight aria-hidden="true" />
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  );
}
