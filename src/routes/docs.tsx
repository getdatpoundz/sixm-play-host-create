import { Link, createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { DiscordButton } from "@/components/landing/Buttons";
import { HeroBackdrop } from "@/components/landing/HeroBackdrop";
import { documentationGroups } from "@/lib/documentation";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/docs")({
  staticData: { sitemap: true },
  head: () => pageHead({
    title: "SIXM Docs — Play, Host a GTA 6 Server & Create Scripts",
    description: "SIXM documentation: account and script marketplace guides, launcher status, GTA 6 (GTA VI) server hosting plans and FiveM server import guidance.",
    path: "/docs",
  }),
  component: DocumentationPage,
});

function statusTone(status: string) {
  if (status === "Available") return "border-primary bg-primary text-primary-foreground";
  if (status.startsWith("In ")) return "border-signal text-signal";
  return "border-foreground/30 text-foreground/80";
}

function DocumentationPage() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="pt-16">
        <div className="relative isolate overflow-hidden bg-hero">
          <HeroBackdrop />
          <div className="mx-auto max-w-[88rem] px-5 py-12 sm:py-16">
            <p className="eyebrow text-primary">SIXM / Documentation</p>
            <h1 className="display mt-4 text-5xl sm:text-7xl">Play. Host. Create.</h1>
            <p className="mt-5 max-w-2xl text-lg text-foreground/85">Confirmed guides for what you can do now, with clear status for what comes next. Public hosting commands and scripting APIs will be documented when confirmed.</p>
          </div>
        </div>
        <div className="mx-auto grid max-w-[88rem] gap-10 px-5 py-12 sm:py-16 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-14">
          <aside>
            <nav aria-label="Documentation topics" className="grid gap-6 border border-border bg-card p-5 lg:sticky lg:top-24">
              {documentationGroups.map((group) => <div key={group.title}>
                <h2 className="eyebrow mb-2 text-xs text-primary">{group.title}</h2>
                {group.topics.map((topic) => <Link key={topic.slug} to="/docs" hash={topic.slug} className="block border-l border-border py-1.5 pl-4 text-sm text-muted-foreground transition-colors hover:border-primary hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring">{topic.title}</Link>)}
              </div>)}
            </nav>
          </aside>
          <div className="min-w-0">
            {documentationGroups.map((group) => <section key={group.title} aria-label={group.title} className="mb-14">
              <h2 className="display text-4xl text-primary">{group.title}</h2>
              <div className="mt-6 grid gap-4">
                {group.topics.map((topic) => <article key={topic.slug} id={topic.slug} className="scroll-mt-24 border border-border bg-card p-6 sm:p-8">
                  <span className={`eyebrow inline-flex border px-2.5 py-1 text-xs ${statusTone(topic.status)}`}>{topic.status}</span>
                  <h3 className="display mt-4 text-3xl sm:text-4xl">{topic.title}</h3>
                  <p className="mt-4 max-w-3xl text-lg leading-relaxed text-foreground/85">{topic.text}</p>
                  <ul className="mt-5 grid max-w-3xl gap-3">{topic.steps.map((step) => <li key={step} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 leading-relaxed text-muted-foreground"><span className="mt-2.5 h-1 w-2 bg-primary" aria-hidden="true" />{step}</li>)}</ul>
                </article>)}
              </div>
            </section>)}
            <div className="grid gap-4 border border-border bg-surface p-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-8">
              <p className="text-foreground/85">Missing something? Ask in Discord and the team will point you in the right direction.</p>
              <DiscordButton size="sm" />
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
