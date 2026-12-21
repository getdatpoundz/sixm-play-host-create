import { Link, createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { DiscordButton } from "@/components/landing/Buttons";
import { documentationGroups } from "@/lib/documentation";

export const Route = createFileRoute("/docs")({
  head: () => ({ meta: [
    { title: "SIXM Documentation — Play, host and create scripts" },
    { name: "description", content: "SIXM account and script marketplace guides, launcher release status, hosting plans and FiveM import guidance." },
    { property: "og:title", content: "SIXM Documentation" },
    { property: "og:description", content: "Confirmed guides and development status for players, server owners and creators." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: DocumentationPage,
});

function DocumentationPage() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-[88rem] px-5 pb-24 pt-32">
        <p className="eyebrow text-primary">SIXM / Documentation</p>
        <h1 className="display mt-5 text-6xl sm:text-8xl">Play. Host. Create.</h1>
        <p className="mt-6 max-w-2xl text-lg text-muted-foreground">Confirmed guides for what you can do now, with clear status for what comes next. Public hosting commands and scripting APIs will be documented when confirmed.</p>
        <div className="mt-14 grid gap-12 lg:grid-cols-[16rem_minmax(0,1fr)]">
          <aside>
            <nav aria-label="Documentation topics" className="grid gap-7 lg:sticky lg:top-24">
              {documentationGroups.map((group) => <div key={group.title}>
                <h2 className="eyebrow mb-3 text-primary">{group.title}</h2>
                {group.topics.map((topic) => <Link key={topic.slug} to="/docs" hash={topic.slug} className="block border-l border-border py-2 pl-4 text-sm text-muted-foreground hover:border-primary hover:text-foreground">{topic.title}</Link>)}
              </div>)}
            </nav>
          </aside>
          <div className="min-w-0">
            {documentationGroups.map((group) => <section key={group.title} aria-label={group.title} className="mb-16">
              <h2 className="display border-b border-border pb-5 text-4xl text-primary">{group.title}</h2>
              {group.topics.map((topic) => <article key={topic.slug} id={topic.slug} className="scroll-mt-24 border-b border-border py-9">
                <p className="eyebrow text-xs text-primary">{topic.status}</p>
                <h3 className="display mt-3 text-3xl sm:text-4xl">{topic.title}</h3>
                <p className="mt-5 max-w-3xl text-lg leading-relaxed text-muted-foreground">{topic.text}</p>
                <ul className="mt-5 grid max-w-3xl gap-3">{topic.steps.map((step) => <li key={step} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 text-foreground/85"><span className="mt-2.5 h-1 w-2 bg-primary" aria-hidden="true" />{step}</li>)}</ul>
              </article>)}
            </section>)}
            <DiscordButton />
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
