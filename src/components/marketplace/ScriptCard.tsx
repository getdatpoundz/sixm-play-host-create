import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Download } from "lucide-react";

import { STATUS_LABEL, type ScriptCardData, type ScriptStatus } from "@/lib/marketplace";
import { cn } from "@/lib/utils";

export function ScriptCard({ script }: { script: ScriptCardData }) {
  return (
    <Link
      to="/marketplace/$slug"
      params={{ slug: script.slug }}
      className="group flex h-full flex-col rounded-xl border border-border bg-card p-5 transition-colors hover:border-input hover:bg-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-secondary-text">{script.category}</span>
        <span className="text-sm text-muted-foreground">Free</span>
      </div>
      {script.official ? <span className="marker mt-4 text-sm">Official SIXM</span> : null}
      <h3 className="display mt-4 text-2xl break-words">{script.title}</h3>
      <p className="mt-3 flex-1 text-sm text-muted-foreground">{script.summary}</p>
      <div className="mt-5 flex items-center justify-between gap-3 border-t border-border pt-4 text-sm">
        <span className="min-w-0 truncate text-foreground/80">by {script.official ? "SIXM" : script.creator}</span>
        <span className="inline-flex shrink-0 items-center gap-3 font-mono text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Download className="size-4" aria-hidden="true" />
            <span aria-label={`${script.downloads} downloads`}>{script.downloads}</span>
          </span>
          <ArrowUpRight className="h-4 w-4 text-foreground transition-colors group-hover:text-primary" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}

export function StatusChip({ status }: { status: ScriptStatus }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-sm border px-2 py-1 text-xs font-medium",
        status === "approved" && "border-border bg-surface text-primary",
        status === "pending" && "border-border text-secondary-text",
        status === "rejected" && "border-destructive/70 text-foreground",
        status === "unpublished" && "border-foreground/30 text-foreground/70",
      )}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}
