import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

import { AdminTag } from "@/components/features/AdminTag";
import { useFeature } from "@/components/features/useFeatures";
import { DiscordButton, RegistrationButton } from "@/components/landing/Buttons";
import { HeroBackdrop } from "@/components/landing/HeroBackdrop";
import { SixmSnail } from "@/components/landing/SixmSnail";

const milestones = [
  ["Built", "Windows launcher"],
  ["In development", "Multiplayer sync improvements"],
  ["Beta goal", "Official SIXM community server"],
] as const;

export function Hero() {
  const hosting = useFeature("server_hosting");
  return (
    <section aria-labelledby="hero-title" className="pt-16">
      <div className="relative isolate bg-surface">
        <HeroBackdrop />
        <div className="site-width grid items-center gap-6 pt-12 pb-6 sm:pt-16 md:grid-cols-[1.1fr_1fr] md:gap-0 md:py-20 lg:min-h-[min(42rem,72svh)] lg:py-24">
          <div className="relative z-10">
            <p className="marker text-sm font-medium text-secondary-text">
              SIXM · Beta signups open
            </p>
            <h1
              id="hero-title"
              className="headline mt-5 text-[clamp(2.6rem,12.8vw,4.5rem)] md:text-[5.6vw] xl:text-[5rem]"
            >
              GTA VI multiplayer
              <br />
              <span className="text-primary">
                built around
                <br />
                your community
              </span>
            </h1>
            <p className="mt-6 max-w-md text-lg leading-7 text-secondary-text">
              Be among the first to experience SIXM. Sign up for the beta and join our Discord for
              exclusive events, development updates and community playtests.
            </p>
            <div className="mt-8 grid gap-3 sm:flex sm:flex-wrap">
              <RegistrationButton size="xl" className="sm:px-10" />
              <DiscordButton size="xl" />
            </div>
            <Link
              to="/"
              hash="beta"
              className="mt-3 inline-flex py-2 text-sm text-secondary-text underline underline-offset-4 hover:text-primary"
            >
              How the early beta draw works
            </Link>
          </div>
          <SixmSnail className="mx-auto w-[86%] max-w-sm md:w-full md:max-w-[35rem]" />
        </div>
      </div>
      <div className="border-y border-border">
        <div className="site-width flex flex-col gap-5 py-6 lg:flex-row lg:items-center lg:gap-10">
          <dl className="grid flex-1 gap-4 sm:grid-cols-3 sm:gap-6">
            {milestones.map(([state, item]) => (
              <div
                key={item}
                className="flex items-center justify-between gap-3 sm:grid sm:justify-start sm:gap-1"
              >
                <dt className="text-right font-medium sm:text-left">{item}</dt>
                <dd
                  className={
                    state === "In development"
                      ? "marker order-first shrink-0 text-sm"
                      : "order-first shrink-0 text-sm text-muted-foreground"
                  }
                >
                  {state}
                </dd>
              </div>
            ))}
          </dl>
          {hosting.allowed ? (
            <Link
              to="/server-hosting"
              className="inline-flex items-center gap-2 border-t border-border pt-4 text-sm font-medium transition-colors hover:text-primary lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10"
            >
              Host a server
              <AdminTag feature="server_hosting" /> <ArrowUpRight aria-hidden="true" />
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  );
}
