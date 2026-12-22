import { SectionHeading } from "@/components/landing/SectionHeading";
import launcherScreenshot from "@/assets/sixm-launcher-screenshot.png.asset.json";

// Only what is visible in the screenshot itself.
const highlights = [
  ["Play", "The official SIXM Free Roam server sits front and centre, one Join button away."],
  ["Servers", "Browse servers and keep favorites, recently played and your own servers within reach."],
  ["Host", "Host a server and open the creator tools from the same window."],
  ["F5", "Press F5 in game to open the menu on supported servers."],
] as const;

export function LauncherShowcase() {
  return (
    <section
      id="launcher"
      aria-labelledby="launcher-title"
      className="relative border-y border-border bg-surface"
    >
      <div className="relative mx-auto max-w-7xl px-5 py-24 sm:py-32">
        <SectionHeading
          eyebrow="Meet the SIXM Launcher"
          title="Everything starts here."
          id="launcher-title"
        >
          The launcher is complete. Public downloads will open with the public servers after
          multiplayer networking is ready.
        </SectionHeading>

        <div className="mt-14 grid gap-10 lg:grid-cols-[minmax(0,1fr)_19rem] lg:items-center lg:gap-12">
          <figure className="min-w-0">
            <div className="border border-primary/40 bg-background shadow-[var(--shadow-glow)]">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border-b border-border px-4 py-3">
                <p className="eyebrow truncate text-xs text-muted-foreground">
                  SIXM Launcher · <span className="text-foreground">Play</span>
                </p>
                <span className="eyebrow border border-primary/60 px-2 py-1 text-xs text-primary">
                  Screenshot
                </span>
              </div>
              <img
                src={launcherScreenshot.url}
                alt="The SIXM launcher's Play screen: the official SIXM Free Roam server with a Join button, an in-game menu panel, quick access to favorites, recently played and your servers, and shortcuts to browse servers, host a server and open creator tools."
                width={1026}
                height={622}
                loading="lazy"
                className="block h-auto w-full"
              />
            </div>
            <figcaption className="mt-4 text-sm text-muted-foreground">
              A real screenshot of the SIXM launcher. Public servers are not open yet, and the
              launcher cannot be downloaded from this website today.
            </figcaption>
          </figure>

          <ul className="grid gap-px border border-border bg-border sm:grid-cols-2 lg:grid-cols-1">
            {highlights.map(([label, text]) => (
              <li key={label} className="bg-card p-5">
                <p className="display text-2xl text-primary">{label}</p>
                <p className="mt-2 text-sm text-foreground/85">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
