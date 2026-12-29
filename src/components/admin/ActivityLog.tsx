import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";

import { LoadingPanel, Notice } from "@/components/account/Fields";
import { outlineButton } from "@/components/marketplace/styles";
import { ACTIVITY_FILTERS, ACTIVITY_FILTER_IDS, ACTIVITY_REFRESH_MS, describeActivity, type ActivityFilter } from "@/lib/activity";
import { getActivity } from "@/lib/activity.functions";

const time = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", second: "2-digit" });

export function ActivityLog({ filter, page }: { filter: ActivityFilter; page: number }) {
  const load = useServerFn(getActivity);
  const { data, isPending, isError } = useQuery({
    queryKey: ["admin", "activity", filter, page],
    queryFn: () => load({ data: { filter, page } }),
    refetchInterval: ACTIVITY_REFRESH_MS,
    placeholderData: keepPreviousData,
  });
  const search = (next: number) => ({ ...(filter === "all" ? {} : { filter }), ...(next > 1 ? { page: next } : {}) });

  return (
    <section aria-labelledby="activity-heading">
      <h2 id="activity-heading" className="display text-3xl">Activity log (Admin)</h2>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
        Newest first, in your local time, updated every 15 seconds. Visits have their own filter and are kept for 7 days.
      </p>
      <nav aria-label="Filter activity" className="mt-5 flex flex-wrap gap-2">
        {ACTIVITY_FILTER_IDS.map((id) => (
          <Link
            key={id}
            to="/admin/activity"
            search={id === "all" ? {} : { filter: id }}
            resetScroll={false}
            aria-current={id === filter ? "true" : undefined}
            className={`rounded-md border px-3 py-2 text-sm ${id === filter ? "border-primary text-foreground" : "border-border text-secondary-text hover:text-foreground"}`}
          >
            {ACTIVITY_FILTERS[id]}
          </Link>
        ))}
      </nav>
      {isPending ? <LoadingPanel label="Loading activity" /> : null}
      {isError ? <div className="mt-4 max-w-xl"><Notice tone="error">The activity log could not update. Trying again automatically.</Notice></div> : null}
      {data?.items.length ? (
        <ul aria-label="Activity" className="mt-4 divide-y divide-border border border-border bg-card">
          {data.items.map((item) => {
            const { who, what, detail } = describeActivity(item);
            return (
              <li key={item.id} className="flex flex-wrap justify-between gap-x-6 gap-y-1 px-5 py-3 text-sm">
                <span className="min-w-0 [overflow-wrap:anywhere]">
                  <span className="text-muted-foreground">{who}</span> · {what} {detail ? <span className="font-medium">{detail}</span> : null}
                </span>
                <time dateTime={item.at} className="font-mono text-xs text-muted-foreground">{time.format(new Date(item.at))}</time>
              </li>
            );
          })}
        </ul>
      ) : data ? (
        <p className="mt-4 border border-border bg-surface p-5 text-muted-foreground">Nothing here yet.</p>
      ) : null}
      {data && (page > 1 || data.more) ? (
        <nav aria-label="Pages" className="mt-6 flex flex-wrap items-center gap-4">
          <Link to="/admin/activity" search={search(page - 1)} resetScroll={false} disabled={page <= 1} className={`${outlineButton} aria-disabled:pointer-events-none aria-disabled:opacity-40`}>Newer</Link>
          <span className="text-sm text-muted-foreground">Page {page}</span>
          <Link to="/admin/activity" search={search(page + 1)} resetScroll={false} disabled={!data.more} className={`${outlineButton} aria-disabled:pointer-events-none aria-disabled:opacity-40`}>Older</Link>
        </nav>
      ) : null}
    </section>
  );
}
