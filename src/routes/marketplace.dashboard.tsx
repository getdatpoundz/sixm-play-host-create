import { redirectIfComingSoon } from "@/lib/upcoming";
import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";

import { LoadingPanel, Notice } from "@/components/account/Fields";
import { DownloadAction } from "@/components/marketplace/DownloadAction";
import { MarketplaceShell, PageHeading } from "@/components/marketplace/MarketplaceShell";
import { RequireAccount } from "@/components/marketplace/RequireAccount";
import { StatusChip } from "@/components/marketplace/ScriptCard";
import { outlineButton, primaryButton } from "@/components/marketplace/styles";
import { getDashboard } from "@/lib/marketplace.functions";

export const Route = createFileRoute("/marketplace/dashboard")({
  beforeLoad: () => redirectIfComingSoon("/marketplace"),
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "My scripts — SIXM Script Marketplace" },
      { name: "description", content: "Your published scripts and your downloaded script library on SIXM." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  return (
    <MarketplaceShell>
      <PageHeading eyebrow="Your marketplace" title="My scripts">
        Scripts you have published and scripts you have downloaded.
      </PageHeading>
      <RequireAccount reason="Sign in to see your scripts and your library.">
        <Dashboard />
      </RequireAccount>
    </MarketplaceShell>
  );
}

function Dashboard() {
  const load = useServerFn(getDashboard);
  const { data, isPending, isError } = useQuery({ queryKey: ["marketplace", "dashboard"], queryFn: () => load() });

  if (isPending) return <LoadingPanel label="Loading your scripts" />;
  if (isError) {
    return (
      <div className="mt-10 max-w-xl">
        <Notice tone="error">Your scripts could not load. Reload the page to try again.</Notice>
      </div>
    );
  }

  return (
    <div className="mt-12 grid gap-14">
      <section aria-labelledby="published-heading">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="published-heading" className="display text-4xl">
              Published by you
            </h2>
            {data.creatorName ? (
              <p className="mt-2 text-sm text-muted-foreground">Creator name: {data.creatorName}</p>
            ) : null}
          </div>
          <Link to="/marketplace/publish" className={primaryButton}>
            Publish a script
          </Link>
        </div>
        {data.scripts.length ? (
          <ul className="mt-6 grid gap-3">
            {data.scripts.map((script) => (
              <li key={script.id} className="grid gap-4 border border-border bg-card p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-3">
                    <h3 className="display min-w-0 text-2xl break-words">{script.title}</h3>
                    <StatusChip status={script.status} />
                  </div>
                  <p className="mt-2 font-mono text-xs text-muted-foreground">
                    {script.versions[0] ? `v${script.versions[0].version}` : "No version"} · {script.downloads} downloads
                  </p>
                  {script.status === "rejected" && script.reviewNote ? (
                    <p className="mt-3 border-l-2 border-destructive pl-3 text-sm text-foreground/85">
                      Note from SIXM: {script.reviewNote}
                    </p>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-2">
                  {script.status === "approved" ? (
                    <Link to="/marketplace/$slug" params={{ slug: script.slug }} className={outlineButton}>
                      View
                    </Link>
                  ) : null}
                  <Link to="/marketplace/edit/$scriptId" params={{ scriptId: script.id }} className={outlineButton}>
                    Manage
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-6 border border-border bg-surface p-6 text-muted-foreground">
            You have not published a script yet.
          </p>
        )}
      </section>

      <section aria-labelledby="library-heading">
        <h2 id="library-heading" className="display text-4xl">
          My library
        </h2>
        {data.library.length ? (
          <ul className="mt-6 grid gap-3">
            {data.library.map((item) => (
              <li key={item.scriptId} className="grid gap-4 border border-border bg-card p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                <div className="min-w-0">
                  <h3 className="display text-2xl break-words">{item.title}</h3>
                  <p className="mt-2 font-mono text-xs text-muted-foreground">
                    Downloaded v{item.downloadedVersion}
                    {item.available && item.latestVersion && item.latestVersion !== item.downloadedVersion
                      ? ` · v${item.latestVersion} available`
                      : ""}
                    {item.available ? "" : " · No longer listed"}
                  </p>
                </div>
                {item.available ? (
                  <div className="flex flex-wrap gap-2">
                    <Link to="/marketplace/$slug" params={{ slug: item.slug }} className={outlineButton}>
                      View
                    </Link>
                    <DownloadAction scriptId={item.scriptId} label="Download latest" variant="outline" />
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-6 border border-border bg-surface p-6">
            <p className="text-muted-foreground">Scripts you download appear here, so you can get new versions later.</p>
            <Link to="/marketplace" className={`${outlineButton} mt-5`}>
              Browse scripts
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
