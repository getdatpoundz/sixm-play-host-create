import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const paths = [
  {
    value: "play",
    number: "01",
    label: "Play",
    headline: "Find your next adventure.",
    text: "Connect with friends, discover custom communities and explore a new way to experience GTA VI together.",
    now: "Create your SIXM account",
    next: "Public Free Roam servers and communities to discover",
  },
  {
    value: "host",
    number: "02",
    label: "Host",
    headline: "Build your own community.",
    text: "Start from scratch or adapt a FiveM setup. Choose your own scripts, menus and economy.",
    now: "Read the hosting guides and prepare your setup",
    next: "Own-server hosting and the FiveM import tool",
  },
  {
    value: "create",
    number: "03",
    label: "Create",
    headline: "Your ideas. Your rules.",
    text: "Share original resources and help shape custom multiplayer with scripts made for the community.",
    now: "Publish free scripts for SIXM review",
    next: "More creator tools and paid scripts later",
  },
] as const;

const actionClass = "eyebrow group inline-flex items-center gap-3 border border-foreground/40 px-6 py-3.5 transition-colors hover:border-primary hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";

function PathAction({ value }: { value: (typeof paths)[number]["value"] }) {
  if (value === "play") {
    return <Link to="/account" search={{ mode: "signup" }} className={actionClass}>Create your account <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" /></Link>;
  }
  if (value === "host") {
    return <Link to="/docs" className={actionClass}>Explore hosting guides <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" /></Link>;
  }
  return <Link to="/marketplace" className={actionClass}>Explore script marketplace <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" /></Link>;
}

export function AudiencePaths() {
  return (
    <section id="platform" aria-labelledby="platform-title" className="px-4 py-16 sm:px-6 sm:py-24">
      <div className="mx-auto max-w-[88rem]">
        <p className="eyebrow text-primary">What is SIXM?</p>
        <h2 id="platform-title" className="display mt-4 text-5xl sm:text-7xl">Play. Host. Create.</h2>

        <Tabs defaultValue="play" className="mt-10 grid border border-border lg:grid-cols-[minmax(18rem,0.75fr)_minmax(0,1.25fr)]">
          <TabsList aria-label="Explore SIXM by audience" className="grid h-auto w-full grid-cols-3 rounded-none bg-transparent p-0 lg:grid-cols-1">
            {paths.map((path) => (
              <TabsTrigger
                key={path.value}
                value={path.value}
                className="group h-auto min-w-0 justify-start rounded-none border-b border-border px-3 py-5 text-left data-[state=active]:bg-hero data-[state=active]:shadow-none lg:border-l lg:px-7 lg:py-8"
              >
                <span className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                  <span className="min-w-0">
                    <span className="display block text-3xl text-foreground/30 transition-colors group-data-[state=active]:text-primary sm:text-4xl">{path.number}</span>
                    <span className="display mt-2 block truncate text-xl sm:text-2xl">{path.label}</span>
                  </span>
                  <ArrowUpRight className="hidden h-5 w-5 text-muted-foreground transition-colors group-data-[state=active]:text-primary lg:block" aria-hidden="true" />
                </span>
              </TabsTrigger>
            ))}
          </TabsList>

          <div className="min-w-0 bg-surface">
            {paths.map((path) => (
              <TabsContent key={path.value} value={path.value} className="mt-0 h-full">
                <article className="flex min-h-[25rem] h-full flex-col justify-between p-6 sm:p-10 lg:p-12">
                  <div>
                    <p className="eyebrow text-primary">{path.number} / {path.label}</p>
                    <h3 className="display mt-5 max-w-xl text-4xl sm:text-5xl">{path.headline}</h3>
                    <p className="mt-5 max-w-xl text-lg text-muted-foreground">{path.text}</p>
                  </div>
                  <div className="mt-10">
                    <dl className="grid gap-4 border-y border-border py-5 text-sm sm:grid-cols-2">
                      <div>
                        <dt className="eyebrow text-xs text-primary">Available now</dt>
                        <dd className="mt-2">{path.now}</dd>
                      </div>
                      <div>
                        <dt className="eyebrow text-xs text-muted-foreground">Coming next</dt>
                        <dd className="mt-2 text-muted-foreground">{path.next}</dd>
                      </div>
                    </dl>
                    <div className="mt-7"><PathAction value={path.value} /></div>
                  </div>
                </article>
              </TabsContent>
            ))}
          </div>
        </Tabs>
      </div>
    </section>
  );
}
