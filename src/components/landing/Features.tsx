import { SectionHeading } from "@/components/landing/SectionHeading";

const groups = [
  {
    title: "Open on the website",
    available: true,
    items: [
      ["One SIXM account", "Register with your email and password. The website and separate Windows launcher are designed to use the same account."],
      ["Free script marketplace", "Browse community scripts, read installation guides and download approved releases when listings are available."],
      ["Publish your scripts", "Submit your own free script as a ZIP. SIXM reviews new scripts and file releases before they are listed."],
      ["Your script library", "Keep track of the scripts you download through your account."],
    ],
  },
  {
    title: "In testing and planned",
    available: false,
    items: [
      ["Private Free Roam testing", "Private sessions are in testing. The public goal is to meet friends at the airport, find them on the map and drive together."],
      ["Your server. Your rules.", "Create your own server and shape it with custom scripts and game modes."],
      ["FiveM import tool", "In testing: reads your server.cfg and flags dependencies and resources to review. Importing does not guarantee automatic compatibility."],
      ["Windows launcher", "In testing as the starting point for SIXM. Public downloads remain temporarily unavailable."],
    ],
  },
] as const;

export function Features() {
  return (
    <section id="features" aria-labelledby="features-title" className="border-t border-border">
      <div className="mx-auto max-w-7xl px-5 py-24 sm:py-32">
        <SectionHeading eyebrow="Features" title="Available now. Built for what comes next." id="features-title">
          Start with your account and free scripts. The Windows launcher, private Free Roam sessions and FiveM import tool
          are in testing. Public gameplay and launcher downloads are not available yet.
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
