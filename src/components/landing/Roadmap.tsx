import { StatusTag } from "@/components/landing/Buttons";
import { SectionHeading } from "@/components/landing/SectionHeading";

const phases = [
  {
    when: "Now",
    title: "Accounts open",
    status: "Alpha",
    items: [
      "Email and password registration",
      "Launcher downloads temporarily unavailable",
      "Alpha: launcher with automatic setup",
      "Alpha: private rooms with invitation codes",
      "Alpha: local test servers",
      "Alpha: FiveM configuration analysis",
    ],
  },
  {
    when: "Next",
    title: "Playing together",
    status: "In Development",
    items: [
      "Free roam sessions",
      "A smoother, more stable setup",
      "Improvements based on Alpha feedback",
    ],
  },
  {
    when: "Later",
    title: "Open communities",
    status: "Planned",
    items: [
      "Public community servers",
      "Always-online hosting",
      "Resources, scripting and custom game modes",
    ],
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
        We build in the open and share progress on Discord. Plans can change, and we do not
        promise dates.
      </SectionHeading>

      <ol className="relative mt-16 grid gap-12 lg:grid-cols-3 lg:gap-10">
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
