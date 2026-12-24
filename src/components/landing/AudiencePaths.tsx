import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Code2, Gamepad2, Server } from "lucide-react";

const action = "eyebrow mt-6 inline-flex w-fit items-center gap-2 border-b-2 border-paper-foreground pb-1 text-sm transition-colors hover:border-paper-muted hover:text-paper-muted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-paper-foreground";
const card = "reveal lift flex flex-col border border-paper-foreground/15 bg-white/60 p-7";
const tag = "eyebrow w-fit border border-paper-foreground/30 px-2 py-1 text-[0.7rem] text-paper-muted";

export function AudiencePaths() {
  return (
    <section id="platform" aria-labelledby="platform-title" className="bg-paper text-paper-foreground">
      <div className="mx-auto max-w-7xl px-5 py-16 sm:py-24">
        <div className="reveal max-w-3xl">
          <p className="eyebrow text-paper-muted">One platform / Three ways in</p>
          <h2 id="platform-title" className="display mt-4 text-4xl sm:text-6xl">Play it. Host it. Build for it.</h2>
        </div>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          <article className={card}>
            <Gamepad2 aria-hidden="true" className="h-9 w-9" />
            <h3 className="display mt-6 text-4xl">Play</h3>
            <p className={`${tag} mt-3`}>Registration open · Gameplay later</p>
            <p className="mt-4 text-lg font-semibold">Find your people. Explore together.</p>
            <p className="mt-2 flex-1 text-paper-muted">Free Roam with friends is the first goal: meet up, find each other on the map and drive together.</p>
            <Link to="/account" search={{ mode: "signup" }} className={action}>Get started <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link>
          </article>
          <article className={card}>
            <Server aria-hidden="true" className="h-9 w-9" />
            <h3 className="display mt-6 text-4xl">Host</h3>
            <p className={`${tag} mt-3`}>Planned</p>
            <p className="mt-4 text-lg font-semibold">Your community. Your rules.</p>
            <p className="mt-2 flex-1 text-paper-muted">Start fresh or adapt a FiveM setup. Own-server hosting follows public servers and is not available yet.</p>
            <Link to="/server-hosting" className={action}>Explore hosting <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link>
          </article>
          <article className={card}>
            <Code2 aria-hidden="true" className="h-9 w-9" />
            <h3 className="display mt-6 text-4xl">Create</h3>
            <p className={`${tag} mt-3`}>Open today</p>
            <p className="mt-4 text-lg font-semibold">Make something the community can use.</p>
            <p className="mt-2 flex-1 text-paper-muted">Share free scripts today. New scripts and releases go through SIXM review before listing.</p>
            <Link to="/marketplace/publish" className={action}>Publish a script <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link>
          </article>
        </div>
        <div className="reveal mt-4 grid gap-5 bg-paper-foreground p-7 text-paper sm:p-9 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
          <div>
            <p className="eyebrow text-xs text-primary">Script marketplace / Free scripts first</p>
            <h3 className="display mt-3 text-3xl sm:text-4xl">Build the next layer of SIXM.</h3>
            <p className="mt-2 text-paper/80">Discover approved community scripts. Paid scripts are planned for later.</p>
          </div>
          <Link to="/marketplace" className="eyebrow inline-flex w-fit items-center gap-2 bg-primary px-6 py-3.5 text-sm text-primary-foreground transition-colors hover:bg-paper focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary">Explore scripts <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link>
        </div>
      </div>
    </section>
  );
}
