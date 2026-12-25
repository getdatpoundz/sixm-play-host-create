import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";

import { LoadingPanel, Notice } from "@/components/account/Fields";
import { DashboardHeading } from "@/components/dashboard/DashboardShell";
import { HostingGuide } from "@/components/dashboard/HostingGuide";
import { LicenseReveal } from "@/components/dashboard/LicenseReveal";
import { ServerForm } from "@/components/dashboard/ServerForm";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { usePlans } from "@/components/dashboard/usePlans";
import { dangerButton, outlineButton } from "@/components/marketplace/styles";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { MODES, maskedLicense } from "@/lib/servers";
import { getServer, rotateLicense, updateServer } from "@/lib/servers.functions";

export const Route = createFileRoute("/dashboard/servers/$serverId")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "Server — SIXM" }, { name: "robots", content: "noindex" }] }),
  component: ServerPage,
});

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function ServerPage() {
  const { serverId } = Route.useParams();
  const valid = UUID.test(serverId);
  const queryClient = useQueryClient();
  const load = useServerFn(getServer);
  const save = useServerFn(updateServer);
  const rotate = useServerFn(rotateLicense);
  const plans = usePlans();
  const { data, isPending, isError } = useQuery({ queryKey: ["dashboard", "server", serverId], enabled: valid, queryFn: () => load({ data: { id: serverId } }) });
  const [license, setLicense] = useState<string | null>(null);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  const saving = useMutation({ mutationFn: save, onSuccess: (result) => (result.ok ? refresh() : undefined) });
  const rotating = useMutation({
    mutationFn: rotate,
    onSuccess: (result) => {
      if (!result.ok) return;
      setLicense(result.license);
      void refresh();
    },
  });

  if (valid && isPending) return <LoadingPanel label="Loading server" />;
  if (isError) return <div className="max-w-xl"><Notice tone="error">The server could not load. Reload the page to try again.</Notice></div>;
  if (!valid || !data) {
    return (
      <>
        <DashboardHeading title="Server not found">This server does not exist or belongs to another account.</DashboardHeading>
        <Link to="/dashboard/servers" className={`${outlineButton} mt-6`}>Back to My Servers</Link>
      </>
    );
  }

  const planSlots = plans.data?.find((plan) => plan.name === data.planName)?.slotLimit ?? data.capacity;
  return (
    <>
      <DashboardHeading title={data.name}>
        <span className="font-mono text-sm">{data.slug}</span> · {MODES[data.mode].label} · {data.capacity} seats · {data.planName}
      </DashboardHeading>

      <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section aria-labelledby="server-settings" className="border border-border bg-card p-6">
          <h2 id="server-settings" className="display text-2xl">Settings</h2>
          <div className="mt-5">
            <ServerForm
              key={data.id}
              initial={{ name: data.name, slug: data.slug, description: data.description, mode: data.mode, region: data.region, language: data.language, seats: data.seats, discordUrl: data.discordUrl }}
              planSlots={planSlots}
              submitLabel="Save settings"
              busy={saving.isPending}
              error={saving.data && !saving.data.ok ? saving.data.error : saving.isError ? "Could not save. Please try again." : null}
              onSubmit={({ slug: _slug, ...details }) => saving.mutate({ data: { id: data.id, details } })}
            />
            {saving.data?.ok ? <div className="mt-4"><Notice tone="success">Settings saved.</Notice></div> : null}
          </div>
        </section>

        <div className="grid content-start gap-6">
          <section aria-labelledby="server-license" className="border border-border bg-card p-6">
            <h2 id="server-license" className="display text-2xl">License</h2>
            <p className="mt-3 break-all font-mono text-sm">{maskedLicense(data.licenseHint)}</p>
            {data.licenseIssuedAt ? <p className="mt-1 text-xs text-muted-foreground">Issued {new Date(data.licenseIssuedAt).toLocaleDateString("en-GB", { dateStyle: "medium" })}</p> : null}
            <p className="mt-3 text-sm text-muted-foreground">
              This license identifies your server to SIXM's cloud services. The current SIXM server does not check it yet; it is ready for when server connection support is released.
            </p>
            {license ? <div className="mt-4"><LicenseReveal license={license} /></div> : null}
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <button type="button" disabled={rotating.isPending} className={`${dangerButton} mt-4 px-4 py-2.5`}>Replace license</button>
              </AlertDialogTrigger>
              <AlertDialogContent className="rounded-none border-border bg-card">
                <AlertDialogHeader>
                  <AlertDialogTitle>Replace this license?</AlertDialogTitle>
                  <AlertDialogDescription>The current license stops working immediately. The new one is shown once.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel className="rounded-none">Cancel</AlertDialogCancel>
                  <AlertDialogAction className="rounded-none" onClick={() => rotating.mutate({ data: { id: data.id } })}>Replace license</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
            {(rotating.data && !rotating.data.ok) || rotating.isError ? <div className="mt-4"><Notice tone="error">The license could not be replaced. Please try again.</Notice></div> : null}
          </section>

          <section aria-labelledby="server-live" className="border border-border bg-card p-6">
            <h2 id="server-live" className="display text-2xl">Live management</h2>
            <ul className="mt-4 grid gap-3 text-sm">
              {["Status and players", "Console", "Files and resources", "Staff"].map((label) => (
                <li key={label} className="flex items-center justify-between gap-3"><span>{label}</span><StatusBadge status="Unavailable" /></li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-muted-foreground">These need server agent support in SIXM, which is not released yet. Nothing here can start, stop or change your server.</p>
          </section>

          <HostingGuide />
        </div>
      </div>
    </>
  );
}
