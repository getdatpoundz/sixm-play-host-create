import { Link } from "@tanstack/react-router";
import { ArrowUpRight, ArrowRight, FileCog, FolderInput, PackageSearch, Wrench } from "lucide-react";
import migrationArtwork from "@/assets/sixm-fivem-migration.png.asset.json";

const steps = [
  { number: "01", icon: FolderInput, title: "Your FiveM setup", text: "Start with the server configuration you already know." },
  { number: "02", icon: FileCog, title: "Analyze server.cfg", text: "The import tool reads your configuration." },
  { number: "03", icon: PackageSearch, title: "Review resources", text: "See the dependencies and resources that need attention." },
  { number: "04", icon: Wrench, title: "Adapt for SIXM", text: "Plan the changes your server setup needs." },
];
const linkClass = "eyebrow inline-flex items-center gap-2 py-3 text-sm transition-colors hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";

export function ServerOwners() {
  return (
    <section id="server-owners" aria-labelledby="server-owners-title" className="overflow-hidden bg-background">
      <div className="mx-auto max-w-7xl px-5 py-16 sm:py-24">
        <div className="reveal grid items-center gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-8">
          <div className="min-w-0">
            <p className="eyebrow text-primary">For the worlds you've already built</p>
            <h2 id="server-owners-title" className="display mt-5 text-5xl sm:text-6xl lg:text-7xl">
              Your FiveM server.<br /><span className="text-primary">A new chapter.</span>
            </h2>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-foreground/85">
              Your community took time to build. So did your server. SIXM is developing a clearer
              path from your existing FiveM setup to a new world in GTA VI.
            </p>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground">
              Start with your server.cfg. Identify your resources and dependencies, then understand
              what needs adapting — without starting the planning from zero.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-2">
              <Link to="/docs" hash="fivem-import" className={`${linkClass} border border-primary/60 bg-primary/5 px-5 text-primary hover:bg-primary/10`}>Explore FiveM import <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link>
              <Link to="/server-hosting" className={linkClass}>Server hosting <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link>
            </div>
          </div>
          <figure className="min-w-0">
            <img
              src={migrationArtwork.url}
              alt="Illustration of a FiveM server folder moving to SIXM, with code, resources and configuration files between them."
              width={1536}
              height={1024}
              loading="lazy"
              className="block h-auto w-full"
            />
            <figcaption className="mt-2 flex items-center justify-center gap-3 font-mono text-xs text-muted-foreground">
              <span>Existing FiveM setup</span><ArrowRight aria-hidden="true" className="size-4 text-primary" /><span className="text-primary">Adapt for SIXM</span>
            </figcaption>
          </figure>
        </div>

        <div className="reveal mt-12 border-y border-border bg-secondary/30 px-5 py-5 sm:mt-16 sm:px-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-6">
            <span className="eyebrow shrink-0 self-start border border-primary/50 px-3 py-2 text-xs text-primary">In testing</span>
            <div>
              <p className="font-semibold text-foreground">A migration path. Not a one-click promise.</p>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Resources may need changes; automatic conversion and full compatibility are not guaranteed. Public import instructions will follow the hosting release.</p>
            </div>
          </div>
        </div>

        <ol className="mt-8 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(({ number, icon: Icon, title, text }) => (
            <li key={number} className="reveal border-b border-border py-6 lg:border-b-0">
              <div className="flex items-center gap-3 text-primary">
                <span className="font-mono text-xs text-muted-foreground">{number}</span>
                <span className="h-px w-8 bg-border" />
                <Icon aria-hidden="true" className="size-5" />
              </div>
              <h3 className="display mt-4 text-2xl">{title}</h3>
              <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
