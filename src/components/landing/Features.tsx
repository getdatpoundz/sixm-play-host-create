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
    title: "Ready, in development and next",
    available: false,
    items: [
      ["Multiplayer synchronization", "Current focus: keeping player movement and shared gameplay state consistent between players and hosted servers, including when network conditions vary."],
      ["Public servers, then your own", "Public Free Roam servers and launcher downloads are next. Own-server creation and FiveM importing follow, with scripts, menus and an economy you choose."],
      ["FiveM import tool", "In testing: reads your server.cfg and flags dependencies and resources to review. Importing does not guarantee automatic compatibility."],
      ["Windows launcher", "The launcher is complete. Public downloads will open alongside the public servers, after multiplayer synchronization is ready."],
    ],
  },
] as const;

export function Features() {
  return (
    <section id="features" aria-labelledby="features-title" className="border-t border-border">
      <div className="mx-auto max-w-7xl px-5 py-24 sm:py-32">
        <SectionHeading eyebrow="Features" title="Available now. Built for what comes next." id="features-title">
          The launcher is complete. Multiplayer networking is the current development focus,
          followed by public servers and launcher downloads. Accounts and free scripts are already open.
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
