import { SectionHeading } from "@/components/landing/SectionHeading";

const groups = [
  {
    title: "Alpha 0.15.0 capabilities",
    available: true,
    items: [
      ["Launcher and automatic setup", "SIXM checks your GTA VI installation and prepares the required components with your approval."],
      ["Separate game profile", "SIXM prepares its own game profile next to your existing installation."],
      ["Private rooms", "Create a room and invite friends with an invitation code."],
      ["Server browser interface", "Filter available test environments and manage favorites."],
      ["Local test servers", "Create and manage test servers on your own PC from the launcher."],
      ["FiveM configuration analysis", "See which of your existing resources require adaptation."],
    ],
  },
  {
    title: "Planned",
    available: false,
    items: [
      ["Public community servers", "Servers anyone can discover and join from the server browser."],
      ["Always-online hosting", "Run a community server around the clock, beyond your own PC."],
      ["Resources and scripting", "Tools for building custom jobs, vehicles, economies and game modes."],
      ["Game modes", "Free roam is in development. Roleplay, racing and more follow."],
    ],
  },
] as const;

export function Features() {
  return (
    <section id="features" aria-labelledby="features-title" className="border-t border-border">
      <div className="mx-auto max-w-7xl px-5 py-24 sm:py-32">
        <SectionHeading eyebrow="Features" title="Alpha capabilities. Future plans." id="features-title">
          Launcher downloads are temporarily unavailable. Here is what the Alpha was designed
          to support, and what is still planned.
        </SectionHeading>

        <div className="mt-16 grid gap-16 lg:grid-cols-2 lg:gap-20">
          {groups.map((group) => (
            <div key={group.title} className="reveal">
              <h3 className="eyebrow flex items-center gap-3 text-base">
                <span
                  aria-hidden="true"
                  className={group.available ? "h-2.5 w-2.5 bg-primary" : "h-2.5 w-2.5 border border-foreground/50"}
                />
                <span className={group.available ? "text-primary" : "text-foreground/80"}>
                  {group.title}
                </span>
              </h3>
              <ul className="mt-6 border-t border-border">
                {group.items.map(([name, text]) => (
                  <li key={name} className="border-b border-border py-5">
                    <p className="display text-2xl">{name}</p>
                    <p className="mt-1.5 text-muted-foreground">{text}</p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
