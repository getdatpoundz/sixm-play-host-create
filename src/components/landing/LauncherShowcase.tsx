import { Gamepad2, Users, Blocks } from "lucide-react";
import launcherMockup from "@/assets/sixm-launcher-monitor.png.asset.json";

// Describe the preview, not the availability of public multiplayer.
const highlights = [
  { icon: Gamepad2, label: "Your next session", text: "A dedicated Play screen, server shortcuts and connection details in one place." },
  { icon: Users, label: "Your people", text: "A friends panel beside your game, with private-session and invite controls shown in the preview." },
  { icon: Blocks, label: "Your own world", text: "Play, Servers, Creator and Network — different sides of SIXM, brought together in one interface." },
] as const;

export function LauncherShowcase() {
  return (
    <section id="launcher" aria-labelledby="launcher-title" className="overflow-hidden border-y border-border bg-surface">
      <div className="mx-auto max-w-7xl px-5 py-16 sm:py-24">
        <div className="reveal grid items-end gap-7 lg:grid-cols-[1.2fr_1fr] lg:gap-16">
          <div>
            <p className="eyebrow text-primary">Meet the SIXM Launcher</p>
            <h2 id="launcher-title" className="display mt-4 text-5xl sm:text-7xl">Everything<br />starts here.</h2>
          </div>
          <div className="max-w-lg lg:pb-2">
            <p className="text-lg text-foreground/85 sm:text-xl">
              Your game. Your people. Your next world. One SIXM interface to bring it all together.
            </p>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              Explore the launcher below. Public downloads and public servers are not open yet;
              multiplayer networking is still in development.
            </p>
          </div>
        </div>

        <figure className="reveal mt-10 sm:mt-14">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="eyebrow text-xs text-muted-foreground">SIXM / Desktop experience</p>
            <span className="eyebrow border border-primary/40 bg-primary/5 px-3 py-2 text-xs text-primary">Interface Preview</span>
          </div>
          <img
            src={launcherMockup.url}
            alt="SIXM launcher displayed on a curved desktop monitor, showing the Play screen, a local server, private-session controls and a friends panel."
            width={1774}
            height={887}
            loading="lazy"
            className="block h-auto w-full"
          />
          <figcaption className="mx-auto mt-4 max-w-2xl text-center text-xs leading-relaxed text-muted-foreground sm:text-sm">
            Launcher interface preview. The local server shown is not a live public server.
            Features and availability may change during development.
          </figcaption>
        </figure>

        <ul className="mt-10 grid border-t border-border sm:mt-14 md:grid-cols-3">
          {highlights.map(({ icon: Icon, label, text }, index) => (
            <li key={label} className="reveal border-b border-border py-7 md:border-b-0 md:px-6 md:first:pl-0 md:last:pr-0">
              <div className="flex items-center justify-between gap-4">
                <Icon className="size-5 text-primary" aria-hidden="true" />
                <span className="eyebrow text-xs text-muted-foreground">0{index + 1}</span>
              </div>
              <h3 className="display mt-4 text-3xl">{label}</h3>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
