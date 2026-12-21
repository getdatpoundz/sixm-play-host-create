import { StatusTag } from "@/components/landing/Buttons";
import { SectionHeading } from "@/components/landing/SectionHeading";

const phases = [
  {
    when: "01", title: "Multiplayer networking", status: "In Development",
    items: ["Windows launcher complete", "Synchronize player movement and shared gameplay between clients and hosted servers", "Refine responsiveness and consistency across network conditions", "Validate the multiplayer experience before public access"],
  },
  {
    when: "02", title: "Public servers & downloads", status: "Planned",
    items: ["Open launcher downloads alongside public Free Roam servers", "Meet at the airport, find friends on the map and drive together", "A fully explored map without story missions", "Optional push-to-talk", "Aiming for two or three public servers"],
  },
  {
    when: "03", title: "Build your own server", status: "Planned",
    items: ["Start from scratch or bring over a FiveM setup", "Choose your own scripts, menus and economy", "Clear steps for resources that need adapting"],
  },
  {
    when: "04", title: "Script marketplace", status: "Alpha",
    items: ["Free scripts and creator submissions on the website", "Scripts and file releases reviewed before approval", "Find and download approved scripts in one place", "Paid scripts and purchases planned for later"],
  },
] as const;

export function Roadmap() {
  return (
    <section
      id="roadmap"
      aria-labelledby="roadmap-title"
      className="mx-auto max-w-7xl px-5 py-24 sm:py-32"
    >
      <SectionHeading eyebrow="Roadmap" title="Where SIXM is headed." id="roadmap-title">
        Launcher complete. Networking first. Public servers and downloads next, then tools to build
        your own server and import a FiveM setup. Free scripts are already on the website; paid scripts come later.
        No release dates are promised.
      </SectionHeading>

      <ol className="relative mt-16 grid gap-12 lg:grid-cols-4 lg:gap-8">
        <span
          aria-hidden="true"
          className="absolute left-0 right-0 top-0 hidden h-px bg-linear-to-r from-primary to-border lg:block"
        />
        {phases.map((phase) => (
          <li key={phase.when} className="reveal relative border-l border-border pl-6 lg:border-l-0 lg:pl-0 lg:pt-10">
            <span
              aria-hidden="true"
              className="absolute -left-1 top-2 h-2 w-2 bg-primary lg:-top-1 lg:left-0"
            />
            <p className="display text-6xl text-primary">{phase.when}</p>
            <div className="mt-4">
              <StatusTag status={phase.status} />
            </div>
            <h3 className="display mt-5 text-3xl">{phase.title}</h3>
            <ul className="mt-4 grid gap-2 text-muted-foreground">
              {phase.items.map((item) => (
                <li key={item} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
                  <span className="mt-2.5 h-1 w-3 bg-border" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </section>
  );
}
