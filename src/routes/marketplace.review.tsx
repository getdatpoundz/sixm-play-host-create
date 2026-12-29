import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";

import { LoadingPanel, Notice } from "@/components/account/Fields";
import { DownloadAction } from "@/components/marketplace/DownloadAction";
import { MarketplaceShell, PageHeading } from "@/components/marketplace/MarketplaceShell";
import { OfficialManager } from "@/components/marketplace/OfficialManager";
import { RequireAdmin } from "@/components/account/RequireAdmin";
import { dangerButton, fieldClass, outlineButton, primaryButton } from "@/components/marketplace/styles";
import { Textarea } from "@/components/ui/textarea";
import { formatBytes, formatDate, type ActionResult, type ReportItem, type ReviewItem } from "@/lib/marketplace";
import { getReviewQueue, removeScript, resolveReport, reviewVersion } from "@/lib/marketplace.functions";
import { betaSignupOnly } from "@/lib/upcoming";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/marketplace/review")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "SIXM" }, { name: "robots", content: "noindex" }] }),
  component: ReviewPage,
});

function ReviewPage() {
  return (
    <RequireAdmin>
      <MarketplaceShell>
        <PageHeading eyebrow="Site management" title="Review scripts (admin)">
          Scripts become visible in the marketplace only after you approve them here.
        </PageHeading>
        <OfficialManager />
        <Queue />
      </MarketplaceShell>
    </RequireAdmin>
  );
}

function Queue() {
  const load = useServerFn(getReviewQueue);
  const { data, isPending, isError } = useQuery({ queryKey: ["marketplace", "review"], queryFn: () => load() });

  if (isPending) return <LoadingPanel label="Loading the review queue" />;
  if (isError) {
    return (
      <div className="mt-10 max-w-xl">
        <Notice tone="error">The review queue could not load. Reload the page to try again.</Notice>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="mt-10 max-w-xl">
        <Notice tone="error">This page is only for SIXM admins.</Notice>
      </div>
    );
  }

  return (
    <div className="mt-12 grid gap-14">
      <section aria-labelledby="queue-heading">
        <h2 id="queue-heading" className="display text-4xl">
          Waiting for review ({data.versions.length}) (admin)
        </h2>
        {data.versions.length ? (
          <ul className="mt-6 grid gap-4">
            {data.versions.map((item) => (
              <li key={item.versionId}>
                <ReviewCard item={item} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-6 border border-border bg-surface p-6 text-muted-foreground">Nothing is waiting for review.</p>
        )}
      </section>

      <section aria-labelledby="reports-heading">
        <h2 id="reports-heading" className="display text-4xl">
          Open reports ({data.reports.length}) (admin)
        </h2>
        {data.reports.length ? (
          <ul className="mt-6 grid gap-4">
            {data.reports.map((report) => (
              <li key={report.id}>
                <ReportCard report={report} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-6 border border-border bg-surface p-6 text-muted-foreground">There are no open reports.</p>
        )}
      </section>
    </div>
  );
}

function useAction(run: () => Promise<ActionResult>) {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const mutation = useMutation({
    mutationFn: async () => {
      const result = await run();
      if (!result.ok) throw new Error(result.error);
    },
    onSuccess: async () => {
      setError(null);
      await queryClient.invalidateQueries({ queryKey: ["marketplace"] });
    },
    onError: (failure) => setError(failure instanceof Error ? failure.message : "That did not work. Try again."),
  });
  return { mutation, error };
}

function NoteField({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (value: string) => void }) {
  return (
    <div className="grid gap-2">
      <label htmlFor={id} className="eyebrow text-xs text-foreground/80">
        {label}
      </label>
      <Textarea id={id} rows={2} maxLength={1000} value={value} onChange={(event) => onChange(event.target.value)} className={cn(fieldClass, "py-3")} />
    </div>
  );
}

function ReviewCard({ item }: { item: ReviewItem }) {
  const review = useServerFn(reviewVersion);
  const [note, setNote] = useState("");
  const approve = useAction(() => review({ data: { versionId: item.versionId, approve: true, note: "" } }));
  const reject = useAction(() => review({ data: { versionId: item.versionId, approve: false, note } }));
  const busy = approve.mutation.isPending || reject.mutation.isPending;
  const error = approve.error ?? reject.error;

  return (
    <article className="grid gap-5 border border-border bg-card p-5 sm:p-6">
      <header>
        <p className="eyebrow text-xs text-primary">
          {item.firstSubmission ? "New script" : "New version of a live script"} · {item.script.category}
        </p>
        <h3 className="display mt-2 text-3xl break-words">{item.script.title}</h3>
        <p className="mt-2 font-mono text-xs text-muted-foreground">
          by {item.script.creator} · v{item.version} · {item.fileName} · {formatBytes(item.fileSize)} · {formatDate(item.createdAt)}
        </p>
      </header>
      <p className="text-foreground/85">{item.script.summary}</p>
      <details className="border border-border p-4">
        <summary className="eyebrow cursor-pointer text-xs">Description and install guide</summary>
        <p className="mt-4 whitespace-pre-line break-words text-sm text-foreground/85">{item.script.description}</p>
        {item.script.installGuide ? (
          <p className="mt-4 whitespace-pre-line break-words border-t border-border pt-4 text-sm text-foreground/85">
            {item.script.installGuide}
          </p>
        ) : null}
      </details>
      {item.changelog ? (
        <p className="whitespace-pre-line break-words text-sm text-muted-foreground">Changes: {item.changelog}</p>
      ) : null}
      <DownloadAction
        scriptId={item.script.id}
        versionId={item.versionId}
        label="Download file to inspect (admin)"
        variant="outline"
        className="justify-self-start"
      />
      <NoteField id={`note-${item.versionId}`} label="Note to the creator (needed to reject)" value={note} onChange={setNote} />
      {error ? <Notice tone="error">{error}</Notice> : null}
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={() => approve.mutation.mutate()} className={primaryButton}>
          Approve (admin)
        </button>
        <button type="button" disabled={busy} onClick={() => reject.mutation.mutate()} className={dangerButton}>
          Reject (admin)
        </button>
      </div>
    </article>
  );
}

function ReportCard({ report }: { report: ReportItem }) {
  const resolve = useServerFn(resolveReport);
  const remove = useServerFn(removeScript);
  const [note, setNote] = useState("");
  const dismiss = useAction(() => resolve({ data: { reportId: report.id } }));
  const takeDown = useAction(() => remove({ data: { scriptId: report.script.id, note } }));
  const busy = dismiss.mutation.isPending || takeDown.mutation.isPending;
  const error = dismiss.error ?? takeDown.error;

  return (
    <article className="grid gap-4 border border-border bg-card p-5 sm:p-6">
      <header>
        <h3 className="display text-2xl break-words">{report.script.title}</h3>
        <p className="mt-1 font-mono text-xs text-muted-foreground">
          Reported {formatDate(report.createdAt)} · {report.script.live ? "Live" : "Not listed"}
        </p>
      </header>
      <p className="whitespace-pre-line break-words text-foreground/85">{report.reason}</p>
      {report.script.live && !betaSignupOnly ? (
        <Link to="/marketplace/$slug" params={{ slug: report.script.slug }} className={cn(outlineButton, "justify-self-start")}>
          View listing
        </Link>
      ) : null}
      <NoteField id={`remove-${report.id}`} label="Note to the creator (needed to remove the script)" value={note} onChange={setNote} />
      {error ? <Notice tone="error">{error}</Notice> : null}
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={() => dismiss.mutation.mutate()} className={outlineButton}>
          Mark as resolved (admin)
        </button>
        {report.script.live ? (
          <button type="button" disabled={busy} onClick={() => takeDown.mutation.mutate()} className={dangerButton}>
            Remove script (admin)
          </button>
        ) : null}
      </div>
    </article>
  );
}
