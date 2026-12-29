import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";

import { LoadingPanel, Notice } from "@/components/account/Fields";
import { Accounts } from "@/components/admin/Accounts";
import { DiscordBonus } from "@/components/admin/DiscordBonus";
import { BetaDraw } from "@/components/admin/BetaDraw";
import { AdminShell } from "@/components/admin/AdminShell";
import { FeatureSwitches } from "@/components/admin/FeatureSwitches";
import { Overview } from "@/components/admin/Overview";
import { Plans } from "@/components/admin/Plans";
import { TesterBuild } from "@/components/admin/TesterBuild";
import { PageHeading } from "@/components/marketplace/MarketplaceShell";
import { RequireAdmin } from "@/components/account/RequireAdmin";
import { cleanPeriod, isAccountFilter, type AccountFilter } from "@/lib/admin";
import { getAdminOverview } from "@/lib/admin.functions";

export const Route = createFileRoute("/admin")({
  staticData: { sitemap: false },
  validateSearch: (search: Record<string, unknown>): { q?: string; filter?: AccountFilter; days?: number; page?: number } => {
    const q = search["q"];
    const filter = search["filter"];
    const days = cleanPeriod(search["days"]);
    const page = search["page"];
    return {
      ...(typeof q === "string" && q ? { q: q.slice(0, 200) } : {}),
      ...(isAccountFilter(filter) && filter !== "all" ? { filter } : {}),
      ...(days ? { days } : {}),
      ...(typeof page === "number" && Number.isInteger(page) && page > 1 ? { page } : {}),
    };
  },
  head: () => ({ meta: [{ title: "SIXM" }, { name: "robots", content: "noindex" }] }),
  component: AdminPage,
});

function AdminPage() {
  return (
    <RequireAdmin>
      <AdminShell>
        <Panel />
      </AdminShell>
    </RequireAdmin>
  );
}

function Panel() {
  const search = Route.useSearch();
  const load = useServerFn(getAdminOverview);
  const { data, isPending, isError } = useQuery({ queryKey: ["admin", "overview"], queryFn: () => load() });

  if (isPending) return <LoadingPanel label="Loading" />;
  if (isError) {
    return (
      <div className="max-w-xl">
        <Notice tone="error">The admin panel could not load. Reload the page to try again.</Notice>
      </div>
    );
  }
  // Members who are not admins see the same thing as for an address that does not exist.
  if (!data) return <PageHeading eyebrow="SIXM" title="Page not found" />;

  return (
    <>
      <PageHeading eyebrow="Site management" title="Signups and accounts (Admin)">
        Everyone who has registered for early access, and the tools to manage their accounts.
      </PageHeading>
      <div className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-14">
        <Overview data={data} />
        <FeatureSwitches />
        <DiscordBonus />
        <BetaDraw />
        <Accounts query={{ q: search.q ?? "", filter: search.filter ?? "all", days: search.days ?? 0, page: search.page ?? 1 }} />
        <TesterBuild />
        <Plans />
      </div>
    </>
  );
}
