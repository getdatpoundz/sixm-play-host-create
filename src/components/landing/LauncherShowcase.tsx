import launcherMockup from "@/assets/sixm-launcher-monitor.png.asset.json";
import { DownloadButton, ReleaseMeta } from "@/components/landing/Buttons";
import { SectionHeading } from "@/components/landing/SectionHeading";

const highlights = [
  ["Play", "Find server shortcuts and connection details on the Play screen."],
  [
    "Friends",
    "See friends alongside your game, with controls for invitations and private sessions.",
  ],
  ["Navigation", "Switch between Servers, Creator and Network from the same window."],
] as const;

export function LauncherShowcase() {
  return (
    <section
      id="launcher"
      aria-labelledby="launcher-title"
      className="border-y border-border bg-surface"
    >
      <div className="site-width py-16 sm:py-20">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading
            id="launcher-title"
            eyebrow="Windows · Interface preview"
            title="Inside the SIXM launcher"
          />
          <div className="flex flex-wrap items-center gap-4">
            <DownloadButton size="sm" describedBy="launcher-release" />
            <ReleaseMeta id="launcher-release" />
          </div>
        </div>
        <figure className="mt-10">
          <img
            src={launcherMockup.url}
            alt="SIXM launcher on a desktop monitor showing the Play screen, a local server, private sessions and the friends panel"
            width={1774}
            height={887}
            loading="lazy"
            className="mx-auto block h-auto w-full max-w-5xl"
          />
          <figcaption className="mt-4 text-center text-sm text-muted-foreground">
            This preview shows a local server. Features may change while multiplayer is in
            development.{" "}
            <a
              href={launcherMockup.url}
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4 hover:text-primary"
            >
              View full size
            </a>
          </figcaption>
        </figure>
        <ul className="mt-10 grid gap-6 border-t border-border pt-8 md:grid-cols-3">
          {highlights.map(([label, text]) => (
            <li key={label}>
              <h3 className="text-lg font-semibold">{label}</h3>
              <p className="mt-2 max-w-sm leading-relaxed text-secondary-text">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
