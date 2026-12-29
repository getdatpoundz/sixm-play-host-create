import type { FeatureStatus } from "@/lib/servers";
import { cn } from "@/lib/utils";

const tone: Record<FeatureStatus, string> = {
  Live: "marker text-foreground",
  "In testing": "text-secondary-text",
  Preview: "text-secondary-text",
  Planned: "text-muted-foreground",
  Unavailable: "text-muted-foreground",
};

/** The one set of availability labels used across the dashboard and hosting pages. */
export function StatusBadge({ status, className }: { status: FeatureStatus; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-sm bg-background px-2 py-1 text-xs font-medium",
        tone[status],
        className,
      )}
    >
      {status}
    </span>
  );
}
