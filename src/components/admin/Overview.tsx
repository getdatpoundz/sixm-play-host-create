import { Link } from "@tanstack/react-router";

import { FEATURES, type FeatureId } from "@/lib/features";
import { formatDate } from "@/lib/marketplace";
import { ACTION_LABELS, ADMIN_ACTIONS, type AdminAction, type AdminOverview } from "@/lib/admin";

function Figure({ label, value, note }: { label: string; value: number; note?: string }) {
  return (
    <div className="border border-border bg-card p-5">
      <dt className="text-sm text-secondary-text">{label}</dt>
      <dd className="mt-2 text-3xl font-medium">{value.toLocaleString("en-GB")}</dd>
      {note ? <p className="mt-1 text-sm text-muted-foreground">{note}</p> : null}
    </div>
  );
}

function targetLabel(action: string, target: string): string {
  return action.endsWith("_feature") && target in FEATURES ? FEATURES[target as FeatureId].name : target;
}

function actionLabel(action: string): string {
  if (action === "start_signup_rules") return "Started new signup rules:";
  if (action === "enable_discord_bonus") return "Turned on:";
  if (action === "disable_discord_bonus") return "Turned off:";
  if (action === "open_feature") return "Opened to everyone:";
  if (action === "close_feature") return "Closed to the public:";
  return (ADMIN_ACTIONS as readonly string[]).includes(action) ? ACTION_LABELS[action as AdminAction] : action;
}

export function Overview({ data }: { data: AdminOverview }) {
  const { stats } = data;
  const peak = Math.max(1, ...stats.daily.map((day) => day.count));
  const share = stats.total ? Math.round((stats.confirmed / stats.total) * 100) : 0;
  const waiting = data.pendingReviews + data.openReports + data.testerRequests;

  return (
    <div className="grid gap-10">
      <section aria-labelledby="figures-heading">
        <h2 id="figures-heading" className="sr-only">
          Signup figures (Admin)
        </h2>
        <dl className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Figure label="Registered" value={stats.total} />
          <Figure label="Today" value={stats.today} note="Since midnight UTC" />
          <Figure label="Last 7 days" value={stats.last7} />
          <Figure label="Last 30 days" value={stats.last30} />
          <Figure label="Email confirmed" value={stats.confirmed} note={`${share}% of all accounts`} />
          <Figure label="Not confirmed" value={stats.total - stats.confirmed} />
          <Figure label="Suspended" value={stats.suspended} />
          <Figure label="Waiting for you" value={waiting} note={`${data.pendingReviews} to review · ${data.openReports} reports · ${data.testerRequests} beta requests`} />
        </dl>
        {data.testerRequests ? (
          <Link to="/admin" search={{ filter: "tester_requests" }} className="eyebrow mt-4 mr-6 inline-block text-xs text-primary hover:underline">
            Show beta requests (Admin) →
          </Link>
        ) : null}
        {data.pendingReviews + data.openReports ? (
          <Link to="/marketplace/review" className="eyebrow mt-4 inline-block text-xs text-primary hover:underline">
            Open the review queue (Admin) →
          </Link>
        ) : null}
      </section>

      <section aria-labelledby="chart-heading" className="border border-border bg-card p-5 sm:p-6">
        <h2 id="chart-heading" className="eyebrow text-xs text-muted-foreground">
          Signups per day · last 30 days UTC (Admin)
        </h2>
        <ol
          className="mt-5 flex h-48 items-end gap-1 border-b border-border"
          aria-label="Signups per day"
        >
          {stats.daily.map((day) => (
            <li
              key={day.day}
              title={`${formatDate(day.day)}: ${day.count}`}
              className="flex h-full min-w-0 flex-1 items-end"
            >
              <span
                className={day.count ? "block w-full bg-primary" : "block w-full bg-border"}
                style={{ height: day.count ? `${Math.max(6, (day.count / peak) * 100)}%` : "2px" }}
              />
              <span className="sr-only">
                {formatDate(day.day)}: {day.count}
              </span>
            </li>
          ))}
        </ol>
        <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
          <span>{formatDate(stats.daily[0]?.day ?? null)}</span>
          <span>Busiest day: {peak === 1 && !stats.last30 ? 0 : peak}</span>
          <span>{formatDate(stats.daily.at(-1)?.day ?? null)}</span>
        </div>
      </section>

      <section aria-labelledby="log-heading">
        <h2 id="log-heading" className="display text-3xl">
          Activity log (Admin)
        </h2>
        {data.log.length ? (
          <ul className="mt-4 divide-y divide-border border border-border bg-card">
            {data.log.map((item) => (
              <li key={item.id} className="flex flex-wrap justify-between gap-x-6 gap-y-1 px-5 py-3 text-sm">
                <span className="min-w-0 break-all">
                  <span className="text-muted-foreground">{item.adminEmail}</span> · {actionLabel(item.action)}{" "}
                  <span className="font-medium">{targetLabel(item.action, item.targetEmail)}</span>
                </span>
                <span className="font-mono text-xs text-muted-foreground">{formatDate(item.createdAt)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 border border-border bg-surface p-5 text-muted-foreground">
            Nothing yet. Suspensions, deletions, admin, beta and feature access changes are recorded here.
          </p>
        )}
      </section>
    </div>
  );
}
