import { createFileRoute } from "@tanstack/react-router";

import { RequireAdmin } from "@/components/account/RequireAdmin";
import { ActivityLog } from "@/components/admin/ActivityLog";
import { AdminShell } from "@/components/admin/AdminShell";
import { LiveVisits } from "@/components/admin/LiveVisits";
import { PageHeading } from "@/components/marketplace/MarketplaceShell";
import { isActivityFilter, type ActivityFilter } from "@/lib/activity";

export const Route = createFileRoute("/admin_/activity")({
  staticData: { sitemap: false },
  validateSearch: (search: Record<string, unknown>): { filter?: ActivityFilter; page?: number } => {
    const filter = search["filter"];
    const page = search["page"];
    return {
      ...(isActivityFilter(filter) && filter !== "all" ? { filter } : {}),
      ...(typeof page === "number" && Number.isInteger(page) && page > 1 ? { page } : {}),
    };
  },
  head: () => ({ meta: [{ title: "SIXM" }, { name: "robots", content: "noindex" }] }),
  component: ActivityPage,
});

function ActivityPage() {
  const { filter = "all", page = 1 } = Route.useSearch();
  return (
    <RequireAdmin>
      <AdminShell>
        <PageHeading eyebrow="Site management" title="Live and activity (Admin)">
          Who is on the site right now, and what has happened on it.
        </PageHeading>
        <div className="mt-12 grid grid-cols-[minmax(0,1fr)] gap-14">
          <LiveVisits />
          <ActivityLog filter={filter} page={page} />
        </div>
      </AdminShell>
    </RequireAdmin>
  );
}
