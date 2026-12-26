import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Download } from "lucide-react";

import { STATUS_LABEL, type ScriptCardData, type ScriptStatus } from "@/lib/marketplace";
import { cn } from "@/lib/utils";

export function ScriptCard({ script }: { script: ScriptCardData }) {
  return (
    <Link
      to="/marketplace/$slug"
      params={{ slug: script.slug }}
      className="lift group flex h-full flex-col border border-border bg-card p-5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="eyebrow text-xs text-primary">{script.category}</span>
        <span className="eyebrow border border-foreground/30 px-2 py-0.5 text-xs text-foreground/80">Free</span>
      </div>
      {script.official ? <span className="eyebrow mt-4 text-xs text-primary">Official SIXM</span> : null}
      <h3 className="display mt-4 text-3xl break-words">{script.title}</h3>
      <p className="mt-3 flex-1 text-sm text-muted-foreground">{script.summary}</p>
      <div className="mt-5 flex items-center justify-between gap-3 border-t border-border pt-4 text-sm">
        <span className="min-w-0 truncate text-foreground/80">by {script.official ? "SIXM" : script.creator}</span>
        <span className="inline-flex shrink-0 items-center gap-3 font-mono text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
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
        "eyebrow inline-flex shrink-0 items-center border px-2.5 py-1 text-xs",
        status === "approved" && "border-primary bg-primary text-primary-foreground",
        status === "pending" && "border-primary/60 text-primary",
        status === "rejected" && "border-destructive/70 text-foreground",
        status === "unpublished" && "border-foreground/30 text-foreground/70",
      )}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}
