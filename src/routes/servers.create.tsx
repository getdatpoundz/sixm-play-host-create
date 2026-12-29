import { RequireAccount } from "@/components/marketplace/RequireAccount";
import { FeatureGate } from "@/components/features/FeatureGate";
import { AdminTag } from "@/components/features/AdminTag";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";

import { LoadingPanel, Notice } from "@/components/account/Fields";
import { DashboardHeading, DashboardShell } from "@/components/dashboard/DashboardShell";
import { HostingGuide } from "@/components/dashboard/HostingGuide";
import { LicenseReveal } from "@/components/dashboard/LicenseReveal";
import { PlanCards } from "@/components/dashboard/PlanCards";
import { ServerForm } from "@/components/dashboard/ServerForm";
import { usePlans } from "@/components/dashboard/usePlans";
import { outlineButton, primaryButton } from "@/components/marketplace/styles";
import { createServer, getDashboard } from "@/lib/servers.functions";

export const Route = createFileRoute("/servers/create")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "SIXM" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <FeatureGate feature="server_hosting">
      <CreatePage />
    </FeatureGate>
  ),
});

function CreatePage() {
  return (
      <DashboardShell>
        <RequireAccount reason="Sign in to register a server.">
          <Create />
        </RequireAccount>
      </DashboardShell>
  );
}

function Create() {
  const queryClient = useQueryClient();
  const load = useServerFn(getDashboard);
  const create = useServerFn(createServer);
  const plans = usePlans();
  const dashboard = useQuery({ queryKey: ["dashboard"], queryFn: () => load() });
  const [plan, setPlan] = useState("starter");
  const creating = useMutation({
    mutationFn: create,
    onSuccess: (result) => (result.ok ? queryClient.invalidateQueries({ queryKey: ["dashboard"] }) : undefined),
  });

  if (creating.data?.ok) {
    return (
      <>
        <DashboardHeading title="Server registered">Save the license, then follow the hosting steps.</DashboardHeading>
        <div className="mt-8 grid max-w-3xl gap-6">
          <LicenseReveal license={creating.data.license} />
          <HostingGuide />
          <Link
            to="/dashboard/servers/$serverId"
            params={{ serverId: creating.data.id }}
            className={`${primaryButton} w-fit`}
          >
            Open my server<AdminTag feature="server_hosting" />
          </Link>
        </div>
      </>
    );
  }

  if (dashboard.isPending) return <LoadingPanel label="Loading" />;
  if (dashboard.isError) return <div className="max-w-xl"><Notice tone="error">This page could not load. Reload to try again.</Notice></div>;

  if (dashboard.data.servers.length >= dashboard.data.serverLimit) {
    return (
      <>
        <DashboardHeading title="Create a server">Your {dashboard.data.planName} plan includes {dashboard.data.serverLimit} server {dashboard.data.serverLimit === 1 ? "license" : "licenses"}, already in use.</DashboardHeading>
        <p className="mt-6 max-w-xl text-muted-foreground">Plans with more servers are planned and cannot be bought yet.</p>
        <Link to="/dashboard/servers" className={`${outlineButton} mt-6`}>
          Open my servers<AdminTag feature="server_hosting" />
        </Link>
      </>
    );
  }

  const planSlots = plans.data?.find((item) => item.id === plan)?.slotLimit ?? 16;
  return (
    <>
      <DashboardHeading title="Create a server">Register your server to get its license and hosting steps. SIXM provides the platform; you host the server yourself.</DashboardHeading>
      <section aria-labelledby="create-plan" className="mt-8">
        <h2 id="create-plan" className="display text-2xl">
          <span className="font-mono text-sm text-primary">01</span> Plan<AdminTag feature="server_hosting" />
        </h2>
        <div className="mt-4"><PlanCards selected={plan} onSelect={setPlan} /></div>
      </section>
      <section aria-labelledby="create-details" className="mt-10 max-w-4xl">
        <h2 id="create-details" className="display text-2xl">
          <span className="font-mono text-sm text-primary">02</span> Server details<AdminTag feature="server_hosting" />
        </h2>
        <div className="mt-4 border border-border bg-card p-6">
          <ServerForm
            withSlug
            planSlots={planSlots}
            submitLabel={<>Register server<AdminTag feature="server_hosting" /></>}
            busy={creating.isPending}
            error={creating.data && !creating.data.ok ? creating.data.error : creating.isError ? "Could not register the server. Please try again." : null}
            onSubmit={(value) => creating.mutate({ data: value })}
          />
        </div>
      </section>
    </>
  );
}
