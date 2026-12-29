import { AdminTag } from "@/components/features/AdminTag";
import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";

import { LoadingPanel, Notice } from "@/components/account/Fields";
import { DashboardHeading } from "@/components/dashboard/DashboardShell";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { outlineButton, primaryButton } from "@/components/marketplace/styles";
import { MODES } from "@/lib/servers";
import { getDashboard } from "@/lib/servers.functions";

export const Route = createFileRoute("/dashboard/")({
  staticData: { sitemap: false },
  component: DashboardHome,
});

const stat = "border border-border bg-card p-5";

function DashboardHome() {
  const load = useServerFn(getDashboard);
  const { data, isPending, isError } = useQuery({ queryKey: ["dashboard"], queryFn: () => load() });

  if (isPending) return <LoadingPanel label="Loading your dashboard" />;
  if (isError) return <div className="max-w-xl"><Notice tone="error">Your dashboard could not load. Reload the page to try again.</Notice></div>;

  const canCreate = data.servers.length < data.serverLimit;
  return (
    <>
      <DashboardHeading title="Dashboard">Your servers, scripts and membership.</DashboardHeading>

      <dl className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className={stat}>
          <dt className="eyebrow text-xs text-muted-foreground">Membership</dt>
          <dd className="display mt-2 text-3xl">{data.planName}</dd>
          <dd className="mt-1 text-sm text-muted-foreground">Paid plans are not open yet.</dd>
        </div>
        <div className={stat}>
          <dt className="eyebrow text-xs text-muted-foreground">Servers</dt>
          <dd className="display mt-2 text-3xl">{data.servers.length} / {data.serverLimit}</dd>
          <dd className="mt-1 text-sm text-muted-foreground">Server licenses in use.</dd>
        </div>
        <div className={stat}>
          <dt className="eyebrow text-xs text-muted-foreground">Published scripts</dt>
          <dd className="display mt-2 text-3xl">{data.publishedScripts}</dd>
          <dd className="mt-1 text-sm text-muted-foreground">In the script marketplace</dd>
        </div>
        <div className={stat}>
          <dt className="eyebrow text-xs text-muted-foreground">Script library</dt>
          <dd className="display mt-2 text-3xl">{data.libraryScripts}</dd>
          <dd className="mt-1 text-sm text-muted-foreground">In the script marketplace</dd>
        </div>
      </dl>

      <section aria-labelledby="dash-servers" className="mt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="dash-servers" className="display text-3xl">
            My servers<AdminTag feature="server_hosting" />
          </h2>
          {canCreate ? (
            <Link to="/servers/create" className={`${primaryButton} px-4 py-2.5`}>
              Create a server<AdminTag feature="server_hosting" />
            </Link>
          ) : null}
        </div>
        {data.servers.length ? (
          <ul className="mt-4 grid gap-2">
            {data.servers.map((server) => (
              <li key={server.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 border border-border bg-card p-4">
                <div className="min-w-0">
                  <h3 className="truncate font-semibold">{server.name}</h3>
                  <p className="mt-1 truncate font-mono text-xs text-muted-foreground">{MODES[server.mode].label} · {server.capacity} seats · {server.planName}</p>
                </div>
                <Link
                  to="/dashboard/servers/$serverId"
                  params={{ serverId: server.id }}
                  className={`${outlineButton} px-4 py-2.5`}
                >
                  Manage<AdminTag feature="server_hosting" />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-4 border border-border bg-card p-6">
            <p className="text-muted-foreground">You have not set up a server yet. Register one to get its license and hosting steps.</p>
            <Link to="/servers/create" className={`${primaryButton} mt-5`}>
              Create your first server<AdminTag feature="server_hosting" />
            </Link>
          </div>
        )}
      </section>

      <section aria-labelledby="dash-later" className="mt-10">
        <h2 id="dash-later" className="display text-3xl">
          Coming to your dashboard<AdminTag feature="server_hosting" />
        </h2>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2">
          {([
            ["Live server status and players", "Unavailable", "Needs server agent support in SIXM."],
            ["Console, files and resources", "Unavailable", "Needs server agent support in SIXM."],
            ["Purchases and billing", "Planned", "Billing is not open."],
            ["Creator earnings", "Planned", "The marketplace is free for now."],
          ] as const).map(([label, status, reason]) => (
            <li key={label} className="border border-border bg-card p-4">
              <div className="flex items-center justify-between gap-3"><span className="font-semibold">{label}</span><StatusBadge status={status} /></div>
              <p className="mt-1 text-sm text-muted-foreground">{reason}</p>
            </li>
          ))}
        </ul>
      </section>

      {data.isAdmin ? (
        <p className="mt-10 text-sm">
          <Link to="/admin" className="text-primary hover:text-foreground">
            Open the SIXM panel (Admin)
          </Link>
        </p>
      ) : null}
    </>
  );
}
