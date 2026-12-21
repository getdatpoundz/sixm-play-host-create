import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import { SectionHeading } from "@/components/landing/SectionHeading";

const paths = [
  {
    number: "01",
    label: "Play",
    headline: "Find your next adventure.",
    text: "Connect with friends, discover custom communities and explore new ways to experience GTA VI.",
    today: "Create your SIXM account",
    vision: "Public communities to discover",
    href: "#features",
    action: "Explore Features",
  },
  {
    number: "02",
    label: "Host",
    headline: "Build your own community.",
    text: "Create and manage your own server, customize your experience and bring players together.",
    today: "Browse free community scripts",
    vision: "Public servers that stay online",
    href: "#server-owners",
    action: "For Server Owners",
  },
  {
    number: "03",
    label: "Create",
    headline: "Your ideas. Your rules.",
    text: "Help shape the future of custom multiplayer with resources, scripts, game modes and original experiences.",
    today: "Submit free scripts for SIXM review",
    vision: "Custom game modes and paid scripts",
    href: "marketplace",
    action: "Explore Script Marketplace",
  },
];

export function AudiencePaths() {
  return (
    <section id="platform" aria-labelledby="platform-title" className="border-t border-border">
      <div className="mx-auto max-w-7xl px-5 py-24 sm:py-32">
        <SectionHeading
          eyebrow="What is SIXM?"
          title="Play. Host. Create."
          id="platform-title"
        >
          SIXM is being built to give players, communities and developers the freedom to create
          their own multiplayer experiences in GTA VI.
        </SectionHeading>
        <p className="mt-6 max-w-xl border-l-2 border-primary pl-4 text-sm text-muted-foreground">
          Accounts and the free script marketplace are open. The launcher is complete, and multiplayer
          synchronization is in development. Public servers and downloads come next, followed by hosting your own server.
        </p>

        <div className="mt-14 grid border-t border-border">
          {paths.map((path) => (
            <article
              key={path.label}
              className="grid gap-6 border-b border-border py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16"
            >
              <p className="display text-6xl text-primary lg:text-8xl">{path.number}</p>
              <div>
                <p className="eyebrow text-primary">
                  {path.number} — {path.label}
                </p>
                <h3 className="display mt-4 text-4xl sm:text-5xl">{path.headline}</h3>
                <p className="mt-5 text-lg text-muted-foreground">{path.text}</p>
                <dl className="mt-7 grid gap-3 border-y border-border py-5 text-sm">
                  <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3">
                    <dt className="eyebrow text-xs text-primary">On the website</dt>
                    <dd>{path.today}</dd>
                  </div>
                  <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-3">
                    <dt className="eyebrow text-xs text-muted-foreground">Our vision</dt>
                    <dd className="text-muted-foreground">{path.vision}</dd>
                  </div>
                </dl>
                {path.href === "marketplace" ? (
                <Link
                  to="/marketplace"
                  className="eyebrow group mt-7 inline-flex items-center gap-3 border border-foreground/40 px-6 py-3.5 transition-colors hover:border-primary hover:text-primary"
                >
                  {path.action}
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
                ) : (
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
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
