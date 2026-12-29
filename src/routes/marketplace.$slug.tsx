import { featureHead } from "@/lib/features";
import { FeatureGate } from "@/components/features/FeatureGate";
import { queryOptions, useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute, notFound, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Flag } from "lucide-react";
import { useState, type FormEvent } from "react";

import { useAuth } from "@/components/account/AuthProvider";
import { Notice } from "@/components/account/Fields";
import { DownloadAction } from "@/components/marketplace/DownloadAction";
import { MarketplaceShell, PageHeading } from "@/components/marketplace/MarketplaceShell";
import { fieldClass, outlineButton, primaryButton } from "@/components/marketplace/styles";
import { Textarea } from "@/components/ui/textarea";
import { formatBytes, formatDate } from "@/lib/marketplace";
import { getScript, reportScript } from "@/lib/marketplace.functions";
import { pageHead } from "@/lib/seo";
import { cn } from "@/lib/utils";

const scriptOptions = (slug: string) =>
  queryOptions({
    queryKey: ["marketplace", "script", slug],
    retry: false,
    queryFn: async () => {
      const script = await getScript({ data: { slug } });
      if (!script) throw notFound();
      return script;
    },
  });

export const Route = createFileRoute("/marketplace/$slug")({
  staticData: { sitemap: true },
  loader: ({ context, params }) =>
    // Closed: nothing is fetched here. An admin's own session loads it after the role check.
    !context.features.marketplace ? undefined : context.queryClient.ensureQueryData(scriptOptions(params.slug)),
  head: ({ loaderData, match }) => {
    if (!match.context.features.marketplace) {
      return featureHead("marketplace", false, pageHead({ title: "", description: "", path: "" }));
    }
    if (!loaderData) {
      return { meta: [{ title: "Script — SIXM Script Marketplace" }, { name: "robots", content: "noindex" }] };
    }
    return pageHead({
      title: `${loaderData.title} — GTA 6 Server Script | SIXM Marketplace`,
      description: loaderData.summary,
      path: `/marketplace/${loaderData.slug}`,
      type: "article",
    });
  },
  errorComponent: ScriptError,
  notFoundComponent: ScriptMissing,
  component: () => (
    <FeatureGate feature="marketplace">
      <ScriptPage />
    </FeatureGate>
  ),
});

function ScriptMissing() {
  return (
    <MarketplaceShell>
      <PageHeading eyebrow="Script marketplace" title="Script not found">
        This script does not exist, is still in review or has been removed.
      </PageHeading>
      <Link to="/marketplace" className={cn(outlineButton, "mt-8")}>
        Browse scripts
      </Link>
    </MarketplaceShell>
  );
}

function ScriptError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <MarketplaceShell>
      <PageHeading eyebrow="Script marketplace" title="This script could not load" />
      <button
        type="button"
        className={cn(primaryButton, "mt-8")}
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        Try again
      </button>
    </MarketplaceShell>
  );
}

function ScriptPage() {
  const { slug } = Route.useParams();
  const { data: script } = useSuspenseQuery(scriptOptions(slug));
  const latest = script.versions[0];

  return (
    <MarketplaceShell>
      <Link to="/marketplace" className="eyebrow inline-flex items-center gap-2 text-xs text-foreground/75 transition-colors hover:text-primary">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        All scripts
      </Link>
      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-16">
        <article className="min-w-0 [overflow-wrap:anywhere]">
          <p className="marker text-sm text-secondary-text">
            {script.category}
            {script.official ? " · Official SIXM" : " · Community script"}
          </p>
          <h1 className="headline mt-3 text-4xl break-words sm:text-6xl">{script.title}</h1>
          <p className="mt-4 text-lg text-secondary-text">{script.summary}</p>
          <p className="mt-3 text-sm text-muted-foreground">by {script.official ? "SIXM" : script.creator}</p>

          <section aria-labelledby="about-script" className="mt-10 border-t border-border pt-8">
            <h2 id="about-script" className="display text-3xl">
              About this script
            </h2>
            <p className="mt-4 whitespace-pre-line break-words text-secondary-text">
              {script.description}
            </p>
          </section>

          {script.installGuide ? (
            <section aria-labelledby="install-script" className="mt-10 border-t border-border pt-8">
              <h2 id="install-script" className="display text-3xl">
                How to install
              </h2>
              <p className="mt-4 whitespace-pre-line break-words text-secondary-text">
                {script.installGuide}
              </p>
            </section>
          ) : null}

          <section aria-labelledby="versions-script" className="mt-10 border-t border-border pt-8">
            <h2 id="versions-script" className="display text-3xl">
              Versions
            </h2>
            <ol className="mt-4 grid gap-4">
              {script.versions.map((version) => (
                <li key={version.id} className="border border-border bg-surface p-4">
                  <p className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="font-mono text-sm text-primary">v{version.version}</span>
                    <span className="font-mono text-xs text-muted-foreground">
                      {formatDate(version.createdAt)} · {formatBytes(version.fileSize)}
                    </span>
                  </p>
                  {version.changelog ? (
                    <p className="mt-2 whitespace-pre-line break-words text-sm text-secondary-text">
                      {version.changelog}
                    </p>
                  ) : null}
                </li>
              ))}
            </ol>
          </section>
        </article>

        <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <div className="border border-border bg-surface p-6">
            <p className="display text-4xl">Free</p>
            <dl className="mt-5 grid gap-2 font-mono text-xs text-muted-foreground">
              {latest ? (
                <div className="flex justify-between gap-4">
                  <dt>Latest version</dt>
                  <dd className="text-foreground">v{latest.version}</dd>
                </div>
              ) : null}
              {latest ? (
                <div className="flex justify-between gap-4">
                  <dt>File size</dt>
                  <dd className="text-foreground">{formatBytes(latest.fileSize)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between gap-4">
                <dt>Downloads</dt>
                <dd className="text-foreground">{script.downloads}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>Listed</dt>
                <dd className="text-foreground">{formatDate(script.publishedAt)}</dd>
              </div>
            </dl>
            <div className="mt-6">
              <DownloadAction scriptId={script.id} label="Download script" className="w-full" />
            </div>
            <p className="mt-4 text-sm text-muted-foreground">
              Reviewed by SIXM before listing. Always read a script before you run it on your server.
            </p>
          </div>
          <ReportForm scriptId={script.id} />
        </aside>
      </div>
    </MarketplaceShell>
  );
}

function ReportForm({ scriptId }: { scriptId: string }) {
  const { status } = useAuth();
  const send = useServerFn(reportScript);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const report = useMutation({
    mutationFn: () => send({ data: { scriptId, reason } }),
    onSuccess: (result) => {
      if (result.ok) {
        setMessage({ tone: "success", text: "Thank you. The SIXM team will look at this script." });
        setOpen(false);
        setReason("");
      } else {
        setMessage({ tone: "error", text: result.error });
      }
    },
    onError: () => setMessage({ tone: "error", text: "The report could not be sent. Try again." }),
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    report.mutate();
  }

  if (status !== "signedIn") return null;
  return (
    <div className="mt-4 grid gap-3">
      {open ? (
        <form onSubmit={submit} className="grid gap-3 border border-border p-4">
          <label htmlFor="report-reason" className="eyebrow text-xs text-foreground/80">
            What is wrong with this script?
          </label>
          <Textarea id="report-reason" rows={4} maxLength={1000} value={reason} onChange={(event) => setReason(event.target.value)} className={cn(fieldClass, "py-3")} />
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={report.isPending} className={primaryButton}>
              Send report
            </button>
            <button type="button" onClick={() => setOpen(false)} className={outlineButton}>
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            setMessage(null);
          }}
          className="eyebrow inline-flex items-center gap-2 justify-self-start text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          <Flag className="h-3.5 w-3.5" aria-hidden="true" />
          Report this script
        </button>
      )}
      {message ? <Notice tone={message.tone}>{message.text}</Notice> : null}
    </div>
  );
}
