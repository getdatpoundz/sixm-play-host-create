import { AdminTag } from "@/components/features/AdminTag";
import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";

import { LoadingPanel, Notice } from "@/components/account/Fields";
import { AnalyticsPanel } from "@/components/dashboard/AnalyticsPanel";
import { DashboardHeading } from "@/components/dashboard/DashboardShell";
import {
  AGENT_REASON,
  ActivityPanel,
  ConnectionLabel,
  LicensePanel,
  OverviewPanel,
  PlayersPanel,
  SettingsPanel,
  StaffPanel,
  UnavailablePanel,
} from "@/components/dashboard/ServerManage";
import { outlineButton } from "@/components/marketplace/styles";
import { MODES } from "@/lib/servers";
import { getManage } from "@/lib/servers.functions";

const TABS = [
  ["overview", "Overview"],
  ["players", "Players"],
  ["resources", "Resources"],
  ["staff", "Staff"],
  ["settings", "Settings"],
  ["license", "License"],
  ["activity", "Activity"],
  ["statistics", "Statistics"],
  ["console", "Console"],
  ["files", "Files"],
] as const;

export const Route = createFileRoute("/dashboard/servers/$serverId")({
  staticData: { sitemap: false },
  validateSearch: (search: Record<string, unknown>): { tab?: string } => (typeof search["tab"] === "string" ? { tab: search["tab"] } : {}),
  head: () => ({ meta: [{ title: "SIXM" }, { name: "robots", content: "noindex" }] }),
  component: ServerPage,
});

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function ServerPage() {
  const { serverId } = Route.useParams();
  const { tab } = Route.useSearch();
  const current = TABS.find(([id]) => id === tab)?.[0] ?? "overview";
  const valid = UUID.test(serverId);
  const load = useServerFn(getManage);
  const { data, isPending, isError } = useQuery({
    queryKey: ["dashboard", "server", serverId],
    enabled: valid,
    queryFn: () => load({ data: { id: serverId } }),
    refetchInterval: 30_000,
  });

  if (valid && isPending) return <LoadingPanel label="Loading server" />;
  if (isError) return <div className="max-w-xl"><Notice tone="error">The server could not load. Reload the page to try again.</Notice></div>;
  if (!valid || !data) {
    return (
      <>
        <DashboardHeading title="Server not found">This server does not exist, or your account has no access to it.</DashboardHeading>
        <Link to="/dashboard/servers" className={`${outlineButton} mt-6`}>
          Back to my servers<AdminTag feature="server_hosting" />
        </Link>
      </>
    );
  }

  const { server } = data;
  return (
    <>
      <DashboardHeading title={server.name} action={<ConnectionLabel online={server.online} />}>
        <span className="font-mono text-sm">{server.slug}</span> · {MODES[server.mode].label} · {server.capacity} seats · {server.planName}
      </DashboardHeading>

      <nav aria-label="Server sections" className="mt-6 flex gap-1 overflow-x-auto border-b border-border">
        {TABS.map(([id, label]) => (
          <Link
            key={id}
            to="/dashboard/servers/$serverId"
            params={{ serverId }}
            search={id === "overview" ? {} : { tab: id }}
            aria-current={current === id ? "page" : undefined}
            className={`eyebrow shrink-0 border-b-2 px-3 py-3 text-xs transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring ${current === id ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}
          >
            {label}<AdminTag feature="server_hosting" />
          </Link>
        ))}
      </nav>

      <div className="mt-8">
        {current === "overview" ? <OverviewPanel data={data} /> : null}
        {current === "players" ? <PlayersPanel data={data} /> : null}
        {current === "staff" ? <StaffPanel data={data} /> : null}
        {current === "settings" ? <SettingsPanel data={data} /> : null}
        {current === "license" ? <LicensePanel data={data} /> : null}
        {current === "statistics" ? <AnalyticsPanel serverId={serverId} /> : null}
        {current === "activity" ? <ActivityPanel data={data} /> : null}
        {current === "resources" ? <UnavailablePanel title="Resources">The SIXM RP server has no resource loader or manifest format yet, so scripts, maps and vehicles cannot be installed or managed from here. Marketplace downloads stay in your script library.</UnavailablePanel> : null}
        {current === "console" ? <UnavailablePanel title="Console">{AGENT_REASON} There is no live console or log stream to show.</UnavailablePanel> : null}
        {current === "files" ? <UnavailablePanel title="Files">{AGENT_REASON} Your server's files stay on the machine that hosts it.</UnavailablePanel> : null}
      </div>
    </>
  );
}
