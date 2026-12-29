import { RequireAccount } from "@/components/marketplace/RequireAccount";
import { FeatureGate } from "@/components/features/FeatureGate";
import { Outlet, createFileRoute } from "@tanstack/react-router";

import { DashboardShell } from "@/components/dashboard/DashboardShell";

export const Route = createFileRoute("/dashboard")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "SIXM" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <FeatureGate feature="server_hosting">
      <DashboardLayout />
    </FeatureGate>
  ),
});

function DashboardLayout() {
  return (
      <DashboardShell>
        <RequireAccount reason="Sign in to open your SIXM dashboard.">
          <Outlet />
        </RequireAccount>
      </DashboardShell>
  );
}
