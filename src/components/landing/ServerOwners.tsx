import { Link } from "@tanstack/react-router";
import { ArrowUpRight, ChevronRight, FileCog, FolderInput, PackageSearch, Wrench } from "lucide-react";

const steps = [
  { number: "01", icon: FolderInput, title: "Your FiveM setup", text: "Start with the server configuration you already know." },
  { number: "02", icon: FileCog, title: "Analyze server.cfg", text: "The import tool reads your configuration." },
  { number: "03", icon: PackageSearch, title: "Review resources", text: "See the dependencies and resources that need attention." },
  { number: "04", icon: Wrench, title: "Adapt for SIXM", text: "Plan the changes your server setup needs." },
];
const linkClass = "eyebrow inline-flex items-center gap-2 py-3 text-sm transition-colors hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";

export function ServerOwners() {
  return (
    <section id="server-owners" aria-labelledby="server-owners-title" className="bg-background">
      <div className="mx-auto max-w-7xl px-5 py-16 sm:py-24">
        <div className="reveal grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end lg:gap-20">
          <div>
            <p className="eyebrow text-primary">FiveM → SIXM / For server owners</p>
            <h2 id="server-owners-title" className="display mt-4 text-4xl sm:text-6xl">
              Your FiveM server. <span className="text-primary">A new chapter.</span>
            </h2>
          </div>
          <div>
            <p className="text-lg text-foreground/85">
              You've built a community. Don't start the planning from zero. SIXM is developing a
              clearer path to bring your existing server setup into GTA VI — one step at a time.
            </p>
            <p className="mt-4 text-sm text-muted-foreground">
              <span className="mr-2 inline-block border border-primary/60 px-2 py-1 font-mono text-xs text-primary">In testing</span>
              Resources may need changes. Automatic conversion and full compatibility are not promised.
            </p>
          </div>
        </div>

        <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(({ number, icon: Icon, title, text }, index) => (
            <li key={number} className="reveal lift relative border border-border bg-card p-6">
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center bg-primary text-primary-foreground">
                  <Icon aria-hidden="true" className="h-5 w-5" />
                </span>
                <span className="font-mono text-xs text-muted-foreground">{number}</span>
              </div>
              <h3 className="display mt-6 text-2xl">{title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{text}</p>
              {index < steps.length - 1 ? (
                <ChevronRight aria-hidden="true" className="absolute -right-3.5 top-1/2 z-10 hidden h-6 w-6 -translate-y-1/2 bg-background text-primary lg:block" />
              ) : null}
            </li>
          ))}
        </ol>

        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2">
          <Link to="/server-hosting" className={`${linkClass} border border-foreground/35 px-5 hover:border-primary`}>Explore server hosting <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link>
          <Link to="/docs" hash="fivem-import" className={linkClass}>Read about FiveM import <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link>
          <p className="font-mono text-xs text-muted-foreground">The migration path, not a live import tool.</p>
        </div>
      </div>
    </section>
  );
}
