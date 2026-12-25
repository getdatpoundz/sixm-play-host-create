import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";

import { LoadingPanel, Notice } from "@/components/account/Fields";
import { DashboardHeading } from "@/components/dashboard/DashboardShell";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { outlineButton, primaryButton } from "@/components/marketplace/styles";
import { MODES } from "@/lib/servers";
import { getDashboard } from "@/lib/servers.functions";

export const Route = createFileRoute("/dashboard/servers/")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "My Servers — SIXM" }, { name: "robots", content: "noindex" }] }),
  component: ServersPage,
});

function ServersPage() {
  const load = useServerFn(getDashboard);
  const { data, isPending, isError } = useQuery({ queryKey: ["dashboard"], queryFn: () => load() });

  if (isPending) return <LoadingPanel label="Loading your servers" />;
  if (isError) return <div className="max-w-xl"><Notice tone="error">Your servers could not load. Reload the page to try again.</Notice></div>;

  const canCreate = data.servers.length < data.serverLimit;
  return (
    <>
      <DashboardHeading
        title="My Servers"
        action={canCreate ? <Link to="/servers/create" className={`${primaryButton} px-4 py-2.5`}>Create a server</Link> : undefined}
      >
        {data.servers.length} of {data.serverLimit} server {data.serverLimit === 1 ? "license" : "licenses"} in use on {data.planName}.
      </DashboardHeading>
      {data.servers.length ? (
        <div className="mt-8 overflow-x-auto border border-border">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="eyebrow border-b border-border bg-card text-xs text-muted-foreground">
              <tr><th className="p-3 font-normal">Server</th><th className="p-3 font-normal">Mode</th><th className="p-3 font-normal">Seats</th><th className="p-3 font-normal">Connection</th><th className="p-3" /></tr>
            </thead>
            <tbody>
              {data.servers.map((server) => (
                <tr key={server.id} className="border-b border-border last:border-0">
                  <td className="p-3"><p className="font-semibold">{server.name}</p><p className="font-mono text-xs text-muted-foreground">{server.slug}</p></td>
                  <td className="p-3">{MODES[server.mode].label}</td>
                  <td className="p-3 font-mono">{server.capacity}</td>
                  <td className="p-3"><StatusBadge status="Unavailable" /></td>
                  <td className="p-3 text-right"><Link to="/dashboard/servers/$serverId" params={{ serverId: server.id }} className={`${outlineButton} px-4 py-2`}>Manage</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="mt-8 max-w-xl border border-border bg-card p-6">
          <p className="text-muted-foreground">No servers yet. Register one to get its license and hosting steps.</p>
          <Link to="/servers/create" className={`${primaryButton} mt-5`}>Create your first server</Link>
        </div>
      )}
      <p className="mt-4 text-sm text-muted-foreground">Connection status needs server agent support in SIXM, which is not released yet.</p>
    </>
  );
}
