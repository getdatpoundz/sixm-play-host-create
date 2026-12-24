import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Code2, Gamepad2, Server } from "lucide-react";

const action = "eyebrow inline-flex w-fit items-center gap-3 border border-border bg-surface px-5 py-3.5 text-sm text-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";
const row = "reveal group grid gap-6 border-t border-border py-8 sm:py-10 lg:grid-cols-[0.85fr_1.2fr_auto] lg:items-center lg:gap-10";
const tag = "eyebrow text-xs text-primary";

export function AudiencePaths() {
  return (
    <section id="platform" aria-labelledby="platform-title" className="border-y border-border bg-card text-foreground">
      <div className="mx-auto max-w-7xl px-5 py-16 sm:py-24">
        <div className="reveal mb-10 grid gap-6 lg:mb-14 lg:grid-cols-[1.4fr_1fr] lg:items-end lg:gap-16">
          <div>
            <p className="eyebrow text-primary">One platform / Three ways in</p>
            <h2 id="platform-title" className="display mt-4 text-5xl sm:text-7xl">Find your place<br />in SIXM.</h2>
          </div>
          <p className="max-w-md text-lg leading-relaxed text-muted-foreground">Come for the game. Bring your community. Build something of your own. Choose where your SIXM story begins.</p>
        </div>
        <div>
          <article className={row}>
            <div className="flex items-center gap-5">
              <Gamepad2 aria-hidden="true" className="size-7 shrink-0 text-primary" />
              <h3 className="display text-6xl sm:text-7xl">Play<span className="text-primary">.</span></h3>
            </div>
            <div>
            <p className={tag}>Registration open · Gameplay later</p>
            <p className="mt-4 text-lg font-semibold">Find your people. Explore together.</p>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground">Free Roam with friends is the first goal: meet up, find each other on the map and drive together.</p>
            </div>
            <Link to="/account" search={{ mode: "signup" }} className={action}>Get started <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link>
          </article>
          <article className={row}>
            <div className="flex items-center gap-5">
              <Server aria-hidden="true" className="size-7 shrink-0 text-primary" />
              <h3 className="display text-6xl sm:text-7xl">Host<span className="text-primary">.</span></h3>
            </div>
            <div>
            <p className={tag}>Planned / Not available yet</p>
            <p className="mt-4 text-lg font-semibold">Your community. Your rules.</p>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground">Start fresh or adapt a FiveM setup. Own-server hosting follows public servers and is not available yet.</p>
            </div>
            <Link to="/server-hosting" className={action}>Explore hosting <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link>
          </article>
          <article className={row}>
            <div className="flex items-center gap-5">
              <Code2 aria-hidden="true" className="size-7 shrink-0 text-primary" />
              <h3 className="display text-6xl sm:text-7xl">Create<span className="text-primary">.</span></h3>
            </div>
            <div>
            <p className={tag}>Open today / Free scripts first</p>
            <p className="mt-4 text-lg font-semibold">Make something the community can use.</p>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground">Share free scripts today. New scripts and releases go through SIXM review before listing.</p>
            </div>
            <Link to="/marketplace/publish" className={action}>Publish a script <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link>
          </article>
        </div>
        <div className="reveal mt-4 grid gap-6 border-l-4 border-primary bg-surface p-6 sm:p-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
          <div>
            <p className="eyebrow text-xs text-primary">Script marketplace / Free scripts first</p>
            <h3 className="display mt-3 text-3xl sm:text-4xl">Build the next layer of SIXM.</h3>
            <p className="mt-2 text-sm text-muted-foreground">Discover approved community scripts. Paid scripts are planned for later.</p>
          </div>
          <Link to="/marketplace" className="eyebrow inline-flex w-fit items-center gap-2 bg-primary px-6 py-3.5 text-sm text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary">Explore scripts <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link>
        </div>
      </div>
    </section>
  );
}
