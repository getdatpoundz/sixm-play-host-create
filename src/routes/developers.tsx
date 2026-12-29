import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

import { useAuth } from "@/components/account/AuthProvider";
import { AdminTag } from "@/components/features/AdminTag";
import { FeatureGate } from "@/components/features/FeatureGate";
import { SectionHeading } from "@/components/landing/SectionHeading";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { outlineButton } from "@/components/marketplace/styles";
import { getDeveloperTopics } from "@/lib/documentation.functions";
import { featureHead } from "@/lib/features";
import { pageHead } from "@/lib/seo";

const topicOptions = (admin: boolean) =>
  queryOptions({ queryKey: ["developer-topics", admin], queryFn: () => getDeveloperTopics() });

export const Route = createFileRoute("/developers")({
  staticData: { sitemap: true },
  loader: async ({ context }) => {
    if (context.features.developer_tools) await context.queryClient.ensureQueryData(topicOptions(false));
  },
  head: ({ match }) =>
    featureHead(
      "developer_tools",
      match.context.features.developer_tools,
      pageHead({
        title: "SIXM Developer Tools — FiveM check and server API",
        description: "Check a FiveM setup for SIXM compatibility and read the current server agent and scripting status.",
        path: "/developers",
      }),
    ),
  component: () => (
    <FeatureGate feature="developer_tools">
      <DevelopersPage />
    </FeatureGate>
  ),
});

function DevelopersPage() {
  const { isAdmin } = useAuth();
  const { data } = useSuspenseQuery(topicOptions(isAdmin));
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <SiteHeader />
      <main className="site-width flex-1 pt-28 pb-20">
        <SectionHeading
          as="h1"
          eyebrow="For developers"
          title={
            <>
              Developer tools
              <AdminTag feature="developer_tools" />
            </>
          }
        >
          Check an existing setup and see which technical interfaces SIXM has today.
        </SectionHeading>
        <div className="mt-10 grid items-start gap-4 lg:grid-cols-3">
          <article className="border border-border bg-card p-6">
            <p className="marker text-sm">In testing</p>
            <h2 className="display mt-3 text-2xl">FiveM compatibility check</h2>
            <p className="mt-3 text-secondary-text">
              Reads a server folder or ZIP in your browser and lists the resources that need work. It doesn’t convert or run them.
            </p>
            <Link to="/fivem-import" className={`${outlineButton} mt-6`}>
              Check a setup <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          </article>
          {(data ?? []).map((topic) => (
            <article key={topic.slug} className="border border-border bg-card p-6 [overflow-wrap:anywhere]">
              <p className="text-sm text-muted-foreground">{topic.status}</p>
              <h2 className="display mt-3 text-2xl">{topic.title}</h2>
              <p className="mt-3 text-secondary-text">{topic.text}</p>
              <ul className="mt-4 grid list-disc gap-2 pl-5 text-sm text-secondary-text">
                {topic.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
