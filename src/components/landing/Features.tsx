import { ArrowUpRight } from "lucide-react";
import { Link } from "@tanstack/react-router";

import { cn } from "@/lib/utils";

const stages = [
  {
    number: "01",
    label: "Available now",
    title: "Accounts & free scripts",
    text: "Create one SIXM account, publish free scripts and download approved community releases.",
    current: true,
  },
  {
    number: "02",
    label: "In development",
    title: "Multiplayer networking",
    text: "Synchronizing player movement and shared gameplay between clients and hosted servers.",
    current: false,
  },
  {
    number: "03",
    label: "Next",
    title: "Public servers & downloads",
    text: "Public Free Roam servers and the launcher download open together after networking is ready.",
    current: false,
  },
  {
    number: "04",
    label: "Later",
    title: "Your server. Your rules.",
    text: "Build a server, adapt a FiveM setup and choose your scripts, menus and economy. Paid scripts come later.",
    current: false,
  },
] as const;

export function Features() {
  return (
    <section id="features" aria-labelledby="features-title" className="border-y border-border bg-surface">
      <div className="mx-auto grid max-w-[88rem] lg:grid-cols-[minmax(19rem,0.72fr)_minmax(0,1.5fr)]">
        <div className="px-5 py-16 sm:px-10 sm:py-20 lg:px-12">
          <div className="lg:sticky lg:top-28">
            <p className="eyebrow text-primary">Development status</p>
            <h2 id="features-title" className="display mt-4 max-w-md text-5xl sm:text-6xl">
              One platform. A clear build order.
            </h2>
            <p className="mt-5 max-w-md text-lg text-muted-foreground">
              What you can use today, what we are building now and what follows. No promised release dates.
            </p>
            <Link
              to="/docs"
              className="eyebrow group mt-8 inline-flex items-center gap-3 text-primary transition-colors hover:text-foreground"
            >
              Read the documentation
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <ol className="border-t border-border lg:border-l lg:border-t-0">
          {stages.map((stage) => (
            <li
              key={stage.number}
              className={cn(
                "grid gap-5 border-b border-border px-5 py-8 last:border-b-0 sm:grid-cols-[4.5rem_minmax(0,1fr)] sm:px-10 sm:py-10",
                stage.current && "bg-background",
              )}
            >
              <p className={cn("display text-5xl", stage.current ? "text-primary" : "text-foreground/25")}>
                {stage.number}
              </p>
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <span className={cn("h-2 w-2", stage.current ? "bg-primary" : "border border-foreground/40")} aria-hidden="true" />
                  <p className={cn("eyebrow text-xs", stage.current ? "text-primary" : "text-muted-foreground")}>{stage.label}</p>
                </div>
                <h3 className="display mt-4 text-3xl sm:text-4xl">{stage.title}</h3>
                <p className="mt-3 max-w-xl text-muted-foreground">{stage.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
