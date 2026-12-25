import { Check } from "lucide-react";

import { LoadingPanel, Notice } from "@/components/account/Fields";
import { RUNTIME_MAX_SEATS, formatPrice, planSelectable, slotLabel, slotStatus, type Plan } from "@/lib/servers";
import { cn } from "@/lib/utils";

import { StatusBadge } from "./StatusBadge";
import { usePlans } from "./usePlans";

function points(plan: Plan): string[] {
  return [
    plan.licenseLimit === null
      ? "Several server licenses (number to be confirmed)"
      : `${plan.licenseLimit} server ${plan.licenseLimit === 1 ? "license" : "licenses"}`,
    plan.publicListing ? "Public server listing" : "Local and private servers",
    `Up to ${slotLabel(plan)} seats per server`,
  ];
}

/** Plan list for the hosting page and server setup. Paid plans are shown but cannot be chosen until billing opens. */
export function PlanCards({ selected, onSelect }: { selected?: string; onSelect?: (id: string) => void }) {
  const { data, isPending, isError } = usePlans();
  if (isPending) return <LoadingPanel label="Loading plans" />;
  if (isError) return <Notice tone="error">The plans could not load. Reload the page to try again.</Notice>;
  return (
    <ul className="grid gap-4 md:grid-cols-3">
      {data.map((plan) => {
        const selectable = planSelectable(plan);
        const active = selected === plan.id;
        return (
          <li key={plan.id} className={cn("flex flex-col border bg-card p-6", active ? "border-primary" : "border-border")}>
            <div className="flex items-start justify-between gap-3">
              <h3 className="display text-3xl">{plan.name}</h3>
              <StatusBadge status={selectable ? "Live" : "Planned"} />
            </div>
            <p className="mt-3 font-mono text-sm text-muted-foreground">
              <span className="display text-4xl text-foreground">{formatPrice(plan.priceCents)}</span> / month
            </p>
            <ul className="mt-5 grid gap-2 text-sm text-foreground/85">
              {points(plan).map((point) => (
                <li key={point} className="grid grid-cols-[auto_minmax(0,1fr)] gap-2">
                  <Check className="mt-0.5 h-4 w-4 text-primary" aria-hidden="true" />
                  {point}
                </li>
              ))}
            </ul>
            {slotStatus(plan) === "Planned" ? (
              <p className="mt-4 text-sm text-muted-foreground">
                SIXM servers run up to {RUNTIME_MAX_SEATS} seats today. Seats above that are planned and are not available yet.
              </p>
            ) : null}
            <div className="mt-auto pt-6">
              {onSelect && selectable ? (
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelect(plan.id)}
                  className={cn(
                    "eyebrow w-full border px-4 py-3 text-sm transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                    active ? "border-primary bg-primary text-primary-foreground" : "border-foreground/40 hover:border-foreground",
                  )}
                >
                  {active ? "Selected" : `Choose ${plan.name}`}
                </button>
              ) : selectable ? (
                <p className="font-mono text-xs text-muted-foreground">Available with every SIXM account.</p>
              ) : (
                <p className="font-mono text-xs text-muted-foreground">Paid plans cannot be bought yet. Billing is not open.</p>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
