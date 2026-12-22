import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

const actionClass = "eyebrow inline-flex w-fit items-center gap-2 py-3 text-sm transition-colors hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";

export function AudiencePaths() {
  return (
    <section id="platform" aria-labelledby="platform-title">
      <div className="mx-auto max-w-7xl px-5 py-16 sm:py-24">
        <p className="eyebrow text-primary">One platform / Different possibilities</p>
        <h2 id="platform-title" className="display mt-4 text-5xl sm:text-7xl">Play it. Host it. Build for it.</h2>
        <div className="mt-10 border-t border-border">
          <article className="grid gap-4 border-b border-border py-7 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] md:items-center md:gap-8">
            <h3 className="display text-5xl text-primary">01 / Play</h3>
            <div><p className="text-lg">Find your people. Explore together.</p><p className="mt-2 text-muted-foreground">Free Roam with friends is the first goal. Registration is open; public gameplay comes later.</p></div>
            <Link to="/account" search={{ mode: "signup" }} className={actionClass}>Get started <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link>
          </article>
          <article className="grid gap-4 border-b border-border py-7 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] md:items-center md:gap-8">
            <h3 className="display text-5xl text-primary">02 / Host</h3>
            <div><p className="text-lg">Your community. Your rules.</p><p className="mt-2 text-muted-foreground">Start fresh or adapt a FiveM setup. Own-server hosting is planned, not available yet.</p></div>
            <Link to="/server-hosting" className={actionClass}>Explore hosting <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link>
          </article>
          <article className="grid gap-4 border-b border-border py-7 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] md:items-center md:gap-8">
            <h3 className="display text-5xl text-primary">03 / Create</h3>
            <div><p className="text-lg">Make something the community can use.</p><p className="mt-2 text-muted-foreground">Share free scripts today. New scripts and releases go through SIXM review before listing.</p></div>
            <Link to="/marketplace/publish" className={actionClass}>Publish a script <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link>
          </article>
        </div>
        <div className="mt-8 grid gap-5 bg-surface p-6 sm:p-8 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
          <div><p className="eyebrow text-xs text-primary">Script marketplace / Free scripts first</p><h3 className="display mt-3 text-3xl sm:text-4xl">Build the next layer of SIXM.</h3><p className="mt-2 text-muted-foreground">Discover approved community scripts. Paid scripts are planned for later.</p></div>
          <Link to="/marketplace" className={`${actionClass} border border-foreground/35 px-5`}>Explore scripts <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link>
        </div>
      </div>
    </section>
  );
}
