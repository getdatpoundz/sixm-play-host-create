import { StatusTag } from "@/components/landing/Buttons";
import { SectionHeading } from "@/components/landing/SectionHeading";

const phases = [
  {
    when: "Now",
    title: "Accounts and free scripts",
    status: "Alpha",
    items: [
      "Email and password registration",
      "Free script marketplace",
      "Creator submissions and SIXM review",
      "Downloads and a personal script library",
      "Launcher downloads temporarily unavailable",
    ],
  },
  {
    when: "Next",
    title: "One launcher. Play together.",
    status: "In Development",
    items: [
      "Windows launcher development",
      "Multiplayer experiences shown in the concept trailer",
      "Feedback from the SIXM community",
    ],
  },
  {
    when: "Later",
    title: "Your server. Your rules.",
    status: "Planned",
    items: [
      "Custom servers and game modes",
      "FiveM resource adaptation tools",
      "Paid scripts in the marketplace",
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
        Join the official SIXM Discord to follow development. This roadmap separates the website
        from our concept vision. Plans can change; no release dates are promised.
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
