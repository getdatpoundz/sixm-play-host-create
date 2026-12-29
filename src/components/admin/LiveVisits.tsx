import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { LoadingPanel, Notice } from "@/components/account/Fields";
import { LIVE_REFRESH_MS, countryName, timeOnSite } from "@/lib/activity";
import { getLiveVisits } from "@/lib/activity.functions";

export function LiveVisits() {
  const load = useServerFn(getLiveVisits);
  const { data, isPending, isError, dataUpdatedAt } = useQuery({
    queryKey: ["admin", "live-visits"],
    queryFn: () => load(),
    refetchInterval: LIVE_REFRESH_MS,
  });

  return (
    <section aria-labelledby="live-heading">
      <h2 id="live-heading" className="display text-3xl">On the site now (Admin)</h2>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
        Updates every 5 seconds. Counts pages in view on the published site, without knowing who the visitor is. Admin pages are left out.
      </p>
      {isPending ? <LoadingPanel label="Loading live visits" /> : null}
      {isError ? <div className="mt-4 max-w-xl"><Notice tone="error">Live visits could not update. Trying again automatically.</Notice></div> : null}
      {data ? (
        <>
          <dl className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
            <div className="col-span-2 border border-border bg-card p-5 sm:col-span-1">
              <dt className="flex items-center gap-2 text-sm text-secondary-text">
                <span aria-hidden className={`size-2 rounded-full ${data.now && !isError ? "animate-pulse bg-primary" : "bg-border"}`} />
                Right now
              </dt>
              <dd className="mt-2 text-3xl font-medium">{data.now.toLocaleString("en-GB")}</dd>
            </div>
            <div className="border border-border bg-card p-5">
              <dt className="text-sm text-secondary-text">Visits, last 24 hours</dt>
              <dd className="mt-2 text-3xl font-medium">{data.visits.toLocaleString("en-GB")}</dd>
            </div>
            <div className="border border-border bg-card p-5">
              <dt className="text-sm text-secondary-text">Pages opened, last 24 hours</dt>
              <dd className="mt-2 text-3xl font-medium">{data.pages.toLocaleString("en-GB")}</dd>
            </div>
          </dl>
          {data.items.length ? (
            <ul aria-label="Current visits" className="mt-4 divide-y divide-border border border-border bg-card">
              {data.items.map((visit) => (
                <li key={visit.id} className="flex flex-wrap justify-between gap-x-6 gap-y-1 px-5 py-3 text-sm">
                  <span className="min-w-0 break-all font-medium">{visit.path}</span>
                  <span className="text-muted-foreground">
                    {countryName(visit.country)} · {visit.device} · {visit.pages === 1 ? "1 page" : `${visit.pages} pages`} · {timeOnSite(visit.startedAt, dataUpdatedAt)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 border border-border bg-surface p-5 text-muted-foreground">No one has the site open right now.</p>
          )}
          {data.now > data.items.length ? <p className="mt-2 text-sm text-muted-foreground">Showing the {data.items.length} newest visits.</p> : null}
        </>
      ) : null}
    </section>
  );
}
