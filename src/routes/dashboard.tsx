import { Outlet, createFileRoute } from "@tanstack/react-router";

import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { RequireAdmin } from "@/components/account/RequireAdmin";

export const Route = createFileRoute("/dashboard")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "SIXM" }, { name: "robots", content: "noindex" }] }),
  component: DashboardLayout,
});

function DashboardLayout() {
  return (
    <RequireAdmin>
      <DashboardShell>
        <Outlet />
      </DashboardShell>
    </RequireAdmin>
  );
}
