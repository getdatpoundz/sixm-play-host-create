import { Link } from "@tanstack/react-router";
import { ArrowDown, ArrowUpRight } from "lucide-react";

const steps = [
  ["01", "Your existing FiveM setup", "Start with the server configuration you already know."],
  ["02", "Analyze server.cfg", "The import tool reads your configuration."],
  ["03", "Review your resources", "Identify dependencies and resources that need attention."],
  ["04", "Adapt for SIXM", "Plan the changes your server setup needs."],
];
const linkClass = "eyebrow inline-flex items-center gap-2 py-3 text-sm transition-colors hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";

export function ServerOwners() {
  return (
    <section id="server-owners" aria-labelledby="server-owners-title" className="border-b border-border">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 sm:py-24 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-24">
        <div>
          <p className="eyebrow text-primary">FiveM → SIXM / For server owners</p>
          <h2 id="server-owners-title" className="display mt-5 max-w-xl text-5xl sm:text-7xl">Your FiveM server.<br /><span className="text-primary">A new chapter.</span></h2>
          <p className="mt-6 max-w-lg text-lg text-muted-foreground">You've built a community. Don't start the planning from zero. SIXM is developing a clearer path to bring your existing server setup into GTA VI.</p>
          <p className="mt-5 max-w-lg text-foreground/85">Read your configuration, review your resources and understand what needs adapting — one step at a time.</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link to="/server-hosting" className={`${linkClass} border border-foreground/35 px-5`}>Explore server hosting <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link>
            <Link to="/docs" hash="fivem-import" className={linkClass}>Read about FiveM import <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link>
          </div>
          <p className="mt-7 max-w-lg text-sm text-muted-foreground"><span className="mr-2 inline-block border border-primary/60 px-2 py-1 font-mono text-xs text-primary">In testing</span> Resources may need changes. Automatic conversion and full compatibility are not promised.</p>
        </div>
        <div className="min-w-0 border-l border-border pl-6 sm:pl-8">
          <p className="eyebrow mb-6 text-xs text-muted-foreground">The migration path / Not a live import tool</p>
          <ol>
            {steps.map(([number, title, text], index) => (
              <li key={number} className="relative border-t border-border py-5">
                <div className="grid grid-cols-[2rem_minmax(0,1fr)] gap-4">
                  <span className="font-mono text-xs text-primary">{number}</span>
                  <div><h3 className="display text-3xl">{title}</h3><p className="mt-2 text-sm text-muted-foreground">{text}</p></div>
                </div>
                {index < steps.length - 1 && <ArrowDown aria-hidden="true" className="mt-5 h-4 w-4 text-primary" />}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
