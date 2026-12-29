import { AdminTag } from "@/components/features/AdminTag";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { LoadingPanel, Notice } from "@/components/account/Fields";
import { getMetrics } from "@/lib/servers.functions";

export function AnalyticsPanel({ serverId }: { serverId: string }) {
  const load = useServerFn(getMetrics);
  const query = useQuery({ queryKey: ["dashboard", "metrics", serverId], queryFn: () => load({ data: { id: serverId } }) });
  if (query.isPending) return <LoadingPanel label="Loading server statistics" />;
  if (query.isError) return <Notice tone="error">Statistics could not load. Reload to try again.</Notice>;
  if (!query.data) return <p className="border border-border bg-card p-6 text-muted-foreground">You do not have activity permission for this server.</p>;
  const rows = query.data.samples;
  return (
    <section aria-labelledby="server-statistics" className="border border-border bg-card p-6">
      <p className="marker text-sm text-secondary-text">Verified agent reports · Last 7 days</p>
      <h2 id="server-statistics" className="display mt-2 text-3xl">Server statistics<AdminTag feature="server_hosting" /></h2>
      <p className="mt-3 max-w-2xl text-muted-foreground">One sample per five-minute interval, grouped by hour in UTC. Missing hours mean no reports, not zero players. This is not uptime or a count of unique players. Separate rooms are never added together.</p>
      {rows.length ? <div className="mt-6 overflow-x-auto"><table className="w-full min-w-[40rem] text-right text-sm [&_tr>:first-child]:text-left">
        <caption className="sr-only">Hourly server reports in UTC</caption>
        <thead className="eyebrow border-b border-border text-xs text-muted-foreground"><tr>{["Hour (UTC)", "Samples", "Avg. players", "Peak players", "Avg. reserved", "Avg. tick rate"].map(label => <th key={label} className="p-3 font-normal">{label}</th>)}</tr></thead>
        <tbody>{rows.map(row => <tr key={row.at} className="border-b border-border last:border-0">
          <td className="p-3 font-mono text-xs">{new Date(row.at).toISOString().slice(0, 16).replace("T", " ")}</td>
          <td className="p-3 font-mono">{row.reports}</td><td className="p-3 font-mono">{row.averagePlayers}</td><td className="p-3 font-mono text-primary">{row.peakPlayers}</td><td className="p-3 font-mono">{row.averageReserved}</td><td className="p-3 font-mono">{row.averageTick === null ? "Not reported" : `${row.averageTick} Hz`}</td>
        </tr>)}</tbody>
      </table></div> : <p className="mt-6 border-t border-border pt-5 text-muted-foreground">No verified reports have been collected in the last seven days. Statistics begin when a compatible server agent connects; no historical data is invented.</p>}
    </section>
  );
}
