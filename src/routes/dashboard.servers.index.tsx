import { AdminTag } from "@/components/features/AdminTag";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";

import { useAuth } from "@/components/account/AuthProvider";
import { LoadingPanel, Notice } from "@/components/account/Fields";
import { DashboardHeading } from "@/components/dashboard/DashboardShell";
import { ConnectionLabel } from "@/components/dashboard/ServerManage";
import { outlineButton, primaryButton } from "@/components/marketplace/styles";
import { PERMISSIONS, isPermission } from "@/lib/agent";
import { MODES, type ServerSummary } from "@/lib/servers";
import { getDashboard, staffAction } from "@/lib/servers.functions";

function ServerTable({ servers, caption }: { servers: ServerSummary[]; caption: string }) {
  return (
    <div className="overflow-x-auto border border-border">
      <table className="w-full min-w-[40rem] text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="eyebrow border-b border-border bg-card text-xs text-muted-foreground">
          <tr><th className="p-3 font-normal">Server</th><th className="p-3 font-normal">Mode</th><th className="p-3 font-normal">Seats</th><th className="p-3 font-normal">Connection</th><th className="p-3" /></tr>
        </thead>
        <tbody>
          {servers.map((server) => (
            <tr key={server.id} className="border-b border-border last:border-0">
              <td className="p-3"><p className="font-semibold">{server.name}</p><p className="font-mono text-xs text-muted-foreground">{server.slug}</p></td>
              <td className="p-3">{MODES[server.mode].label}</td>
              <td className="p-3 font-mono">{server.capacity}</td>
              <td className="p-3"><ConnectionLabel online={server.online} /></td>
              <td className="p-3 text-right">
                <Link
                  to="/dashboard/servers/$serverId"
                  params={{ serverId: server.id }}
                  className={`${outlineButton} px-4 py-2`}
                >
                  Manage<AdminTag feature="server_hosting" />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const Route = createFileRoute("/dashboard/servers/")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "SIXM" }, { name: "robots", content: "noindex" }] }),
  component: ServersPage,
});

function ServersPage() {
  const load = useServerFn(getDashboard);
  const { data, isPending, isError } = useQuery({ queryKey: ["dashboard"], queryFn: () => load() });
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const respond = useMutation({ mutationFn: useServerFn(staffAction), onSuccess: () => queryClient.invalidateQueries({ queryKey: ["dashboard"] }) });

  if (isPending) return <LoadingPanel label="Loading your servers" />;
  if (isError) return <div className="max-w-xl"><Notice tone="error">Your servers could not load. Reload the page to try again.</Notice></div>;

  const canCreate = data.servers.length < data.serverLimit;
  return (
    <>
      <DashboardHeading
        title="My servers"
        action={
          canCreate ? (
            <Link to="/servers/create" className={`${primaryButton} px-4 py-2.5`}>
              Create a server<AdminTag feature="server_hosting" />
            </Link>
          ) : undefined
        }
      >
        {data.servers.length} of {data.serverLimit} server {data.serverLimit === 1 ? "license" : "licenses"} in use on {data.planName}.
      </DashboardHeading>
      {data.servers.length ? (
        <div className="mt-8"><ServerTable servers={data.servers} caption="Servers you own" /></div>
      ) : (
        <div className="mt-8 max-w-xl border border-border bg-card p-6">
          <p className="text-muted-foreground">No servers yet. Register one to get its license and hosting steps.</p>
          <Link to="/servers/create" className={`${primaryButton} mt-5`}>
            Create your first server<AdminTag feature="server_hosting" />
          </Link>
        </div>
      )}
      <p className="mt-4 text-sm text-muted-foreground">A server shows as online only while it is connected. Connecting needs server agent support in SIXM, which is not released yet.</p>

      {data.invitations.length ? (
        <section aria-labelledby="staff-invitations" className="mt-10">
          <h2 id="staff-invitations" className="display text-3xl">
            Staff invitations<AdminTag feature="server_hosting" />
          </h2>
          <ul className="mt-4 grid gap-2">
            {data.invitations.map((invitation) => (
              <li key={invitation.serverId} className="grid gap-3 border border-border bg-card p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{invitation.serverName}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{invitation.permissions.filter(isPermission).map((id) => PERMISSIONS[id]).join(", ")}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={respond.isPending}
                    className={`${primaryButton} px-4 py-2`}
                    onClick={() =>
                      respond.mutate({ data: { id: invitation.serverId, action: "accept" } })
                    }
                  >
                    Accept<AdminTag feature="server_hosting" />
                  </button>
                  <button
                    type="button"
                    disabled={respond.isPending || !user}
                    className={`${outlineButton} px-4 py-2`}
                    onClick={() =>
                      user
                        ? respond.mutate({
                            data: { id: invitation.serverId, action: "remove", target: user.id },
                          })
                        : undefined
                    }
                  >
                    Decline<AdminTag feature="server_hosting" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
          {(respond.data && !respond.data.ok) || respond.isError ? <div className="mt-4 max-w-xl"><Notice tone="error">{respond.data && !respond.data.ok ? respond.data.error : "Something went wrong. Please try again."}</Notice></div> : null}
        </section>
      ) : null}

      {data.staffServers.length ? (
        <section aria-labelledby="staff-servers" className="mt-10">
          <h2 id="staff-servers" className="display text-3xl">
            Servers you help run<AdminTag feature="server_hosting" />
          </h2>
          <div className="mt-4"><ServerTable servers={data.staffServers} caption="Servers where you are staff" /></div>
        </section>
      ) : null}
    </>
  );
}
