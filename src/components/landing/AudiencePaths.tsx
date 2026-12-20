import { ArrowRight } from "lucide-react";

import createImage from "@/assets/path-create.jpg";
import hostImage from "@/assets/path-host.jpg";
import playImage from "@/assets/path-play.jpg";
import { SectionHeading } from "@/components/landing/SectionHeading";
import { cn } from "@/lib/utils";

const paths = [
  {
    number: "01",
    label: "Play",
    headline: "Find your next adventure.",
    text: "Connect with friends, discover custom communities and explore new ways to experience GTA VI.",
    today: "Private rooms with invitation codes",
    vision: "Public communities to discover",
    href: "#features",
    action: "Explore Features",
    image: playImage,
    alt: "Three friends walking towards sports cars on a neon-lit waterfront",
  },
  {
    number: "02",
    label: "Host",
    headline: "Build your own community.",
    text: "Create and manage your own server, customize your experience and bring players together.",
    today: "Local test servers in the launcher",
    vision: "Public servers that stay online",
    href: "#server-owners",
    action: "For Server Owners",
    image: hostImage,
    alt: "A line of custom cars and people gathered on a rooftop above a city skyline",
  },
  {
    number: "03",
    label: "Create",
    headline: "Your ideas. Your rules.",
    text: "Help shape the future of custom multiplayer with resources, scripts, game modes and original experiences.",
    today: "FiveM configuration analysis",
    vision: "Resources, scripts and custom game modes",
    href: "#roadmap",
    action: "Developer Roadmap",
    image: createImage,
    alt: "A garage workshop with a custom car on a lift and code on a monitor",
  },
];

export function AudiencePaths() {
  return (
    <section id="platform" aria-labelledby="platform-title" className="border-t border-border">
      <div className="mx-auto max-w-7xl px-5 py-24 sm:py-32">
        <SectionHeading
          eyebrow="What is SIXM?"
          title="One platform. Endless possibilities."
          id="platform-title"
        >
          SIXM is being built to give players, communities and developers the freedom to create
          their own multiplayer experiences in GTA VI.
        </SectionHeading>
        <p className="mt-6 max-w-xl border-l-2 border-primary pl-4 text-sm text-muted-foreground">
          SIXM is in Public Alpha. Parts of what you see below describe our development vision.
          Each area shows what works today and what is still ahead.
        </p>

        <div className="mt-20 grid gap-24 lg:gap-32">
          {paths.map((path, index) => (
            <article
              key={path.label}
              className="reveal grid items-center gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16"
            >
              <div className={cn("relative", index % 2 === 1 && "lg:order-2")}>
                <img
                  src={path.image}
                  alt={path.alt}
                  width={1600}
                  height={900}
                  loading="lazy"
                  className="aspect-video w-full object-cover"
                />
                <span
                  aria-hidden="true"
                  className="display absolute -bottom-6 right-4 text-8xl text-primary sm:text-9xl"
                >
                  {path.number}
                </span>
              </div>
              <div>
                <p className="eyebrow text-primary">
                  {path.number} — {path.label}
                </p>
                <h3 className="display mt-4 text-5xl sm:text-6xl">{path.headline}</h3>
                <p className="mt-5 text-lg text-muted-foreground">{path.text}</p>
                <dl className="mt-7 grid gap-3 border-y border-border py-5 text-sm">
                  <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3">
                    <dt className="eyebrow text-xs text-primary">In the Alpha</dt>
                    <dd>{path.today}</dd>
                  </div>
                  <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3">
                    <dt className="eyebrow text-xs text-muted-foreground">Our vision</dt>
                    <dd className="text-muted-foreground">{path.vision}</dd>
                  </div>
                </dl>
                <a
                  href={path.href}
                  className="eyebrow group mt-7 inline-flex items-center gap-3 border border-foreground/40 px-6 py-3.5 transition-colors hover:border-primary hover:text-primary"
                >
                  {path.action}
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
