import { ComingSoon } from "@/components/landing/ComingSoon";
import { betaSignupOnly, upcomingHead } from "@/lib/upcoming";
import { useAuth } from "@/components/account/AuthProvider";
import { Link, createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { DiscordButton } from "@/components/landing/Buttons";
import { ChevronDown } from "lucide-react";
import { useEffect, useState } from "react";
import { visibleDocumentation } from "@/lib/documentation";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/docs")({
  staticData: { sitemap: !betaSignupOnly },
  head: () =>
    betaSignupOnly
      ? upcomingHead("/docs")
      : pageHead({
          title: "SIXM Docs — Play and create scripts",
          description:
            "SIXM guides for your account, the launcher, community scripts and the marketplace.",
          path: "/docs",
        }),
  component: betaSignupOnly ? () => <ComingSoon path="/docs" /> : DocumentationPage,
});

function DocumentationPage() {
  const { isAdmin } = useAuth();
  const documentationGroups = visibleDocumentation(isAdmin);
  const [topicsOpen, setTopicsOpen] = useState(false);

  // The target may only appear after the role check on a direct link.
  useEffect(() => {
    if (isAdmin && window.location.hash) {
      document.getElementById(window.location.hash.slice(1))?.scrollIntoView();
    }
  }, [isAdmin]);

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="pt-16">
        <div className="border-b border-border bg-surface">
          <div className="site-width py-10 sm:py-12">
            <p className="marker text-sm text-secondary-text">SIXM guides</p>
            <h1 className="headline mt-3 text-5xl sm:text-6xl">Documentation</h1>
            <p className="mt-4 max-w-2xl text-lg text-secondary-text">
              Set up your account, learn about the launcher or publish a script. Each topic shows
              what’s available today.
            </p>
          </div>
        </div>
        <div className="site-width grid gap-8 py-8 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-16 lg:py-12">
          <aside>
            <button
              type="button"
              aria-expanded={topicsOpen}
              aria-controls="docs-topics"
              onClick={() => setTopicsOpen(!topicsOpen)}
              className="flex w-full items-center justify-between border border-input px-4 py-3 font-medium lg:hidden"
            >
              Browse topics
              <ChevronDown aria-hidden="true" className={topicsOpen ? "rotate-180" : ""} />
            </button>
            <nav
              id="docs-topics"
              aria-label="Documentation topics"
              className={`${topicsOpen ? "grid" : "hidden"} gap-6 py-4 lg:sticky lg:top-24 lg:grid lg:max-h-[calc(100dvh-8rem)] lg:overflow-auto lg:py-0`}
            >
              {documentationGroups.map((group) => (
                <div key={group.title}>
                  <h2 className="mb-2 text-sm font-semibold">{group.title}</h2>
                  {group.topics.map((topic) => (
                    <Link
                      key={topic.slug}
                      to="/docs"
                      hash={topic.slug}
                      onClick={() => setTopicsOpen(false)}
                      activeOptions={{ includeHash: true }}
                      className="block rounded-sm px-3 py-2 text-sm text-secondary-text transition-colors hover:bg-card hover:text-foreground data-[status=active]:bg-card data-[status=active]:text-primary"
                    >
                      {topic.title}
                    </Link>
                  ))}
                </div>
              ))}
            </nav>
          </aside>
          <div className="min-w-0 max-w-4xl [overflow-wrap:anywhere]">
            {documentationGroups.map((group) => (
              <section key={group.title} aria-label={group.title} className="mb-14">
                <h2 className="display text-3xl">{group.title}</h2>
                <div className="mt-5 divide-y divide-border border-y border-border">
                  {group.topics.map((topic) => (
                    <article
                      key={topic.slug}
                      id={topic.slug}
                      tabIndex={-1}
                      className="py-8 target:bg-surface target:rounded-lg target:px-5"
                    >
                      <span
                        className={
                          topic.status === "Available"
                            ? "marker text-sm"
                            : "text-sm text-muted-foreground"
                        }
                      >
                        {topic.status}
                      </span>
                      <h3 className="display mt-2 text-2xl">{topic.title}</h3>
                      <p className="mt-4 max-w-3xl leading-relaxed text-secondary-text">
                        {topic.text}
                      </p>
                      <ul className="mt-5 grid max-w-3xl gap-3">
                        {topic.steps.map((step) => (
                          <li
                            key={step}
                            className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 leading-relaxed text-secondary-text"
                          >
                            <span
                              className="mt-3 h-px w-3 bg-muted-foreground"
                              aria-hidden="true"
                            />
                            {step}
                          </li>
                        ))}
                      </ul>
                    </article>
                  ))}
                </div>
              </section>
            ))}
            <div className="grid gap-4 border border-border bg-surface p-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-8">
              <p className="text-foreground/85">
                Missing something? Ask in Discord and the team will point you in the right
                direction.
              </p>
              <DiscordButton size="sm" />
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
