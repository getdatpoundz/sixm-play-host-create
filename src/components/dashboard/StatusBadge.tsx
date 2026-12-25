import type { FeatureStatus } from "@/lib/servers";
import { cn } from "@/lib/utils";

const tone: Record<FeatureStatus, string> = {
  Live: "border-primary bg-primary text-primary-foreground",
  "In testing": "border-primary text-primary",
  Preview: "border-foreground/40 text-foreground/85",
  Planned: "border-foreground/30 text-foreground/75",
  Unavailable: "border-foreground/20 text-muted-foreground",
};

/** The one set of availability labels used across the dashboard and hosting pages. */
export function StatusBadge({ status, className }: { status: FeatureStatus; className?: string }) {
  return <span className={cn("eyebrow inline-flex shrink-0 border px-2 py-0.5 text-[0.6875rem]", tone[status], className)}>{status}</span>;
}
