import { AdminTag } from "@/components/features/AdminTag";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent, type ReactNode } from "react";

import { Notice } from "@/components/account/Fields";
import { dangerButton, fieldClass, labelClass, outlineButton, primaryButton } from "@/components/marketplace/styles";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ACTIVITY_LABEL, PERMISSIONS, controlState, grantable, isPermission, type Permission } from "@/lib/agent";
import { MODES, maskedLicense, seatLine, type ManageData } from "@/lib/servers";
import { queueCommand, rotateLicense, setVisibility, staffAction, updateServer } from "@/lib/servers.functions";

import { HostingGuide } from "./HostingGuide";
import { LicenseReveal } from "./LicenseReveal";
import { ServerForm } from "./ServerForm";
import { StatusBadge } from "./StatusBadge";
import { usePlans } from "./usePlans";

const panel = "border border-border bg-card p-6";
const small = "px-4 py-2.5";
const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
const AGENT_REASON = "This needs server agent support in SIXM, which is not released yet.";

type Result = { ok: true } | { ok: false; error: string };

/** Runs a dashboard action, refreshes the page data when it worked and keeps the outcome for a notice. */
function useAction<TInput>(fn: (input: { data: TInput }) => Promise<Result>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: TInput) => fn({ data }),
    onSuccess: (result) => (result.ok ? queryClient.invalidateQueries({ queryKey: ["dashboard"] }) : undefined),
  });
}

function Outcome({ action, done }: { action: { data?: Result | undefined; isError: boolean }; done: string }) {
  if (action.isError) return <div className="mt-4"><Notice tone="error">Something went wrong. Please try again.</Notice></div>;
  if (!action.data) return null;
  return <div className="mt-4"><Notice tone={action.data.ok ? "success" : "error"}>{action.data.ok ? done : action.data.error}</Notice></div>;
}

function NoPermission({ children }: { children: ReactNode }) {
  return <div className={`${panel} max-w-xl`}><p className="text-muted-foreground">{children}</p></div>;
}

export function UnavailablePanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={`${panel} max-w-2xl`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="display text-2xl">{title}<AdminTag feature="server_hosting" /></h2>
        <StatusBadge status="Unavailable" />
      </div>
      <p className="mt-3 text-muted-foreground">{children}</p>
    </section>
  );
}

export function ConnectionLabel({ online }: { online: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm">
      <span aria-hidden="true" className={`h-2 w-2 rounded-full ${online ? "bg-primary" : "bg-foreground/30"}`} />
      {online ? "Online" : "Offline"}
    </span>
  );
}

function CopyAddress({ address }: { address: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className={`${outlineButton} px-3 py-1.5 text-xs`}
      onClick={() => void navigator.clipboard.writeText(address).then(() => setCopied(true), () => setCopied(false))}
    >
      {copied ? "Copied" : "Copy address"}<AdminTag feature="server_hosting" />
    </button>
  );
}

export function OverviewPanel({ data }: { data: ManageData }) {
  const { status, server } = data;
  const fact = "border border-border bg-background p-4";
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <section aria-labelledby="overview-status" className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="overview-status" className="display text-2xl">
            Connection<AdminTag feature="server_hosting" />
          </h2>
          <ConnectionLabel online={server.online} />
        </div>
        {status ? (
          <>
            <p className="mt-2 text-sm text-muted-foreground">Last report {when(status.heartbeatAt)}.{server.online ? "" : " The figures below are from that report."}</p>
            <dl className="mt-5 grid gap-3 sm:grid-cols-2">
              <div className={fact}><dt className="eyebrow text-xs text-muted-foreground">Players</dt><dd className="mt-1 font-mono text-lg">{seatLine(status)}</dd></div>
              <div className={fact}><dt className="eyebrow text-xs text-muted-foreground">Tick rate</dt><dd className="mt-1 font-mono text-lg">{status.tickRate ? `${status.tickRate} Hz` : "Not reported"}</dd></div>
              <div className={fact}>
                <dt className="eyebrow text-xs text-muted-foreground">Address</dt>
                <dd className="mt-1 flex flex-wrap items-center gap-3 font-mono text-sm">{status.address ?? "Not reported"}{status.address ? <CopyAddress address={status.address} /> : null}</dd>
              </div>
              <div className={fact}><dt className="eyebrow text-xs text-muted-foreground">Server version</dt><dd className="mt-1 font-mono text-sm">{status.version || "Not reported"}</dd></div>
            </dl>
            {status.rooms.length ? (
              <div className="mt-5 overflow-x-auto border border-border">
                <table className="w-full text-left text-sm">
                  <caption className="sr-only">Rooms. Each room is separate; seats are never added together.</caption>
                  <thead className="eyebrow border-b border-border text-xs text-muted-foreground"><tr><th className="p-3 font-normal">Room</th><th className="p-3 font-normal">Players</th></tr></thead>
                  <tbody>{status.rooms.map((room) => <tr key={room.id} className="border-b border-border last:border-0"><td className="p-3">{room.name}</td><td className="p-3 font-mono">{room.players} / {room.capacity}</td></tr>)}</tbody>
                </table>
              </div>
            ) : null}
          </>
        ) : (
          <p className="mt-3 text-muted-foreground">This server has never connected. Connecting needs server agent support in SIXM, which is not released yet, so status stays empty for now.</p>
        )}
      </section>

      <div className="grid content-start gap-6">
        <section aria-labelledby="overview-power" className={panel}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="overview-power" className="display text-2xl">
              Power<AdminTag feature="server_hosting" />
            </h2>
            <StatusBadge status="Unavailable" />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {["Start", "Stop", "Restart"].map((label) => (
              <button
                key={label}
                type="button"
                disabled
                aria-describedby="power-reason"
                className={`${outlineButton} ${small}`}
              >
                {label}<AdminTag feature="server_hosting" />
              </button>
            ))}
          </div>
          <p id="power-reason" className="mt-3 text-sm text-muted-foreground">{AGENT_REASON} Nothing here can start, stop or change your server.</p>
        </section>
        <section aria-labelledby="overview-server" className={panel}>
          <h2 id="overview-server" className="display text-2xl">
            Server<AdminTag feature="server_hosting" />
          </h2>
          <dl className="mt-4 grid gap-2 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Mode</dt><dd>{MODES[server.mode].label}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Seats players can use</dt><dd className="font-mono">{server.capacity}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Plan</dt><dd>{server.planName}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Listing</dt><dd>{data.visibility === "public" ? "Public" : "Private"}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Your role</dt><dd>{data.role === "owner" ? "Owner" : "Staff"}</dd></div>
          </dl>
        </section>
        {status ? null : <HostingGuide />}
      </div>
    </div>
  );
}

export function PlayersPanel({ data }: { data: ManageData }) {
  const send = useAction(useServerFn(queueCommand));
  const [text, setText] = useState("");
  if (!data.players) return <NoPermission>You do not have permission to see this server's players.</NoPermission>;
  const context = { online: data.server.online, capabilities: data.capabilities, permissions: data.permissions };
  const announce = controlState("announce", context);
  const kick = controlState("kick", context);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (announce.enabled && text.trim()) send.mutate({ id: data.server.id, kind: "announce", payload: { text: text.trim() } }, { onSuccess: (result) => (result.ok ? setText("") : undefined) });
  };
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <section aria-labelledby="players-list" className={panel}>
        <h2 id="players-list" className="display text-2xl">
          Connected players<AdminTag feature="server_hosting" />
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">Only players whose SIXM account has been verified on this server are listed.</p>
        {data.players.length ? (
          <div className="mt-5 overflow-x-auto border border-border">
            <table className="w-full min-w-[32rem] text-left text-sm">
              <thead className="eyebrow border-b border-border text-xs text-muted-foreground"><tr><th className="p-3 font-normal">Player</th><th className="p-3 font-normal">Account ID</th><th className="p-3 font-normal">Ping</th><th className="p-3" /></tr></thead>
              <tbody>
                {data.players.map((player) => (
                  <tr key={player.accountId} className="border-b border-border last:border-0">
                    <td className="p-3 font-semibold">{player.name ?? "No name set"}</td>
                    <td className="p-3 font-mono text-xs text-muted-foreground">{player.accountId.slice(0, 8)}</td>
                    <td className="p-3 font-mono">{player.ping === null || player.ping < 0 ? "Unknown" : `${player.ping} ms`}</td>
                    <td className="p-3 text-right">
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <button
                            type="button"
                            disabled={!kick.enabled || send.isPending}
                            title={kick.reason ?? undefined}
                            className={`${dangerButton} px-3 py-1.5 text-xs`}
                          >
                            Remove<AdminTag feature="server_hosting" />
                          </button>
                        </AlertDialogTrigger>
                        <AlertDialogContent className="rounded-md border-border bg-card">
                          <AlertDialogHeader><AlertDialogTitle>Remove {player.name ?? "this player"}?</AlertDialogTitle><AlertDialogDescription>The request is sent to your server. It is done only when the server confirms it.</AlertDialogDescription></AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel className="rounded-md">Cancel</AlertDialogCancel>
                            <AlertDialogAction
                              className="rounded-md"
                              onClick={() =>
                                send.mutate({
                                  id: data.server.id,
                                  kind: "kick",
                                  payload: { account_id: player.accountId, reason: "" },
                                })
                              }
                            >
                              Remove player<AdminTag feature="server_hosting" />
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-5 text-muted-foreground">{data.server.online ? "No verified players are connected right now." : "The server is not connected, so there are no players to show."}</p>
        )}
        {kick.reason && data.permissions.includes("kick") ? <p className="mt-3 text-sm text-muted-foreground">Removing players: {kick.reason}</p> : null}
      </section>

      <div className="grid content-start gap-6">
        <section aria-labelledby="players-announce" className={panel}>
          <h2 id="players-announce" className="display text-2xl">
            Announcement<AdminTag feature="server_hosting" />
          </h2>
          <form onSubmit={submit} className="mt-4 grid gap-3">
            <Label htmlFor="announce-text" className={labelClass}>Message to all players</Label>
            <Input id="announce-text" maxLength={200} disabled={!announce.enabled} value={text} onChange={(event) => setText(event.target.value)} aria-describedby="announce-reason" className={`${fieldClass} h-12`} />
            <p id="announce-reason" className="text-sm text-muted-foreground">{announce.reason ?? "Sent to your server, which shows it in game chat."}</p>
            <button
              type="submit"
              disabled={!announce.enabled || send.isPending || !text.trim()}
              className={`${primaryButton} ${small} w-fit`}
            >
              Send<AdminTag feature="server_hosting" />
            </button>
          </form>
          <Outcome action={send} done="Sent to the server. It shows as confirmed below once the server reports back." />
        </section>
        {data.commands.length ? (
          <section aria-labelledby="players-actions" className={panel}>
            <h2 id="players-actions" className="display text-2xl">
              Recent actions<AdminTag feature="server_hosting" />
            </h2>
            <ul className="mt-4 grid gap-2 text-sm">
              {data.commands.map((command) => (
                <li key={command.id} className="flex items-center justify-between gap-3"><span>{command.kind === "kick" ? "Remove player" : "Announcement"} <span className="text-muted-foreground">· {when(command.at)}</span></span><span className="font-mono text-xs">{command.state}</span></li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </div>
  );
}

function PermissionPicker({ idPrefix, options, value, onChange }: { idPrefix: string; options: Permission[]; value: Permission[]; onChange: (next: Permission[]) => void }) {
  return (
    <fieldset className="grid gap-2 sm:grid-cols-2">
      <legend className={`${labelClass} mb-2`}>Permissions</legend>
      {options.map((id) => (
        <div key={id} className="flex items-center gap-2">
          <Checkbox id={`${idPrefix}-${id}`} checked={value.includes(id)} onCheckedChange={(checked) => onChange(checked === true ? [...value, id] : value.filter((item) => item !== id))} />
          <Label htmlFor={`${idPrefix}-${id}`} className="text-sm font-normal">{PERMISSIONS[id]}</Label>
        </div>
      ))}
    </fieldset>
  );
}

export function StaffPanel({ data }: { data: ManageData }) {
  const act = useAction(useServerFn(staffAction));
  const [username, setUsername] = useState("");
  const [chosen, setChosen] = useState<Permission[]>(["players"]);
  const [editing, setEditing] = useState<{ accountId: string; permissions: Permission[] } | null>(null);
  if (!data.staff) return <NoPermission>You do not have permission to manage this server's staff.</NoPermission>;
  const isOwner = data.role === "owner";
  const options = grantable(data.permissions, isOwner);
  const invite = (event: FormEvent) => {
    event.preventDefault();
    act.mutate({ id: data.server.id, action: "invite", username: username.trim(), permissions: chosen }, { onSuccess: (result) => (result.ok ? setUsername("") : undefined) });
  };
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <section aria-labelledby="staff-list" className={panel}>
        <h2 id="staff-list" className="display text-2xl">
          Staff<AdminTag feature="server_hosting" />
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">Staff permissions apply to this server only. They are separate from SIXM platform admin.</p>
        {data.staff.length ? (
          <ul className="mt-5 grid gap-3">
            {data.staff.map((member) => {
              const locked = !isOwner && member.permissions.includes("staff");
              const open = editing?.accountId === member.accountId;
              return (
                <li key={member.accountId} className="border border-border bg-background p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{member.name ?? "No name set"} <span className="eyebrow ml-2 text-xs text-muted-foreground">{member.status === "active" ? "Active" : "Invited"}</span></p>
                      <p className="mt-1 text-sm text-muted-foreground">{member.permissions.filter(isPermission).map((id) => PERMISSIONS[id]).join(", ")}</p>
                    </div>
                    {locked ? null : (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          className={`${outlineButton} px-3 py-1.5 text-xs`}
                          onClick={() =>
                            setEditing(
                              open
                                ? null
                                : {
                                    accountId: member.accountId,
                                    permissions: member.permissions.filter(isPermission),
                                  },
                            )
                          }
                        >
                          {open ? "Cancel" : <>Edit<AdminTag feature="server_hosting" /></>}
                        </button>
                        <button
                          type="button"
                          disabled={act.isPending}
                          className={`${dangerButton} px-3 py-1.5 text-xs`}
                          onClick={() =>
                            act.mutate({
                              id: data.server.id,
                              action: "remove",
                              target: member.accountId,
                            })
                          }
                        >
                          Remove<AdminTag feature="server_hosting" />
                        </button>
                      </div>
                    )}
                  </div>
                  {open && editing ? (
                    <div className="mt-4 grid gap-3">
                      <PermissionPicker idPrefix={`edit-${member.accountId}`} options={options} value={editing.permissions} onChange={(permissions) => setEditing({ accountId: member.accountId, permissions })} />
                      <button
                        type="button"
                        disabled={act.isPending || !editing.permissions.length}
                        className={`${primaryButton} ${small} w-fit`}
                        onClick={() =>
                          act.mutate(
                            {
                              id: data.server.id,
                              action: "set",
                              target: member.accountId,
                              permissions: editing.permissions,
                            },
                            { onSuccess: (result) => (result.ok ? setEditing(null) : undefined) },
                          )
                        }
                      >
                        Save permissions<AdminTag feature="server_hosting" />
                      </button>
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-5 text-muted-foreground">No staff yet. Invite a SIXM member by their name.</p>
        )}
        <Outcome action={act} done="Staff updated." />
      </section>

      <section aria-labelledby="staff-invite" className={`${panel} h-fit`}>
        <h2 id="staff-invite" className="display text-2xl">
          Invite staff<AdminTag feature="server_hosting" />
        </h2>
        <form onSubmit={invite} className="mt-4 grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="staff-name" className={labelClass}>SIXM name</Label>
            <Input id="staff-name" required minLength={3} maxLength={20} value={username} onChange={(event) => setUsername(event.target.value)} className={`${fieldClass} h-12`} />
          </div>
          <PermissionPicker idPrefix="invite" options={options} value={chosen} onChange={setChosen} />
          <p className="text-sm text-muted-foreground">The member must accept the invitation in their dashboard before they get access.</p>
          <button
            type="submit"
            disabled={act.isPending || !chosen.length}
            className={`${primaryButton} ${small} w-fit`}
          >
            Send invitation<AdminTag feature="server_hosting" />
          </button>
        </form>
      </section>
    </div>
  );
}

export function SettingsPanel({ data }: { data: ManageData }) {
  const save = useAction(useServerFn(updateServer));
  const visibility = useAction(useServerFn(setVisibility));
  const plans = usePlans();
  const { server } = data;
  const planSlots = plans.data?.find((plan) => plan.name === server.planName)?.slotLimit ?? server.capacity;
  const isPublic = data.visibility === "public";
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      {data.permissions.includes("settings") ? (
        <section aria-labelledby="server-settings" className={panel}>
          <h2 id="server-settings" className="display text-2xl">
            Settings<AdminTag feature="server_hosting" />
          </h2>
          <div className="mt-5">
            <ServerForm
              key={server.id}
              initial={{ name: server.name, slug: server.slug, description: server.description, mode: server.mode, region: server.region, language: server.language, seats: server.seats, discordUrl: server.discordUrl }}
              planSlots={planSlots}
              submitLabel={<>Save settings<AdminTag feature="server_hosting" /></>}
              busy={save.isPending}
              error={save.data && !save.data.ok ? save.data.error : save.isError ? "Could not save. Please try again." : null}
              onSubmit={({ slug: _slug, ...details }) => save.mutate({ id: server.id, details })}
            />
            {save.data?.ok ? <div className="mt-4"><Notice tone="success">Settings saved.</Notice></div> : null}
          </div>
        </section>
      ) : (
        <NoPermission>You do not have permission to change this server's settings.</NoPermission>
      )}
      <section aria-labelledby="server-visibility" className={`${panel} h-fit`}>
        <h2 id="server-visibility" className="display text-2xl">
          Public listing<AdminTag feature="server_hosting" />
        </h2>
        <p className="mt-3 text-sm">This server is <strong>{isPublic ? "public" : "private"}</strong>.</p>
        <p className="mt-2 text-sm text-muted-foreground">A public server appears in the server list only while it is connected and reporting. A private server is never listed.</p>
        {data.role === "owner" ? (
          <>
            <button
              type="button"
              disabled={visibility.isPending || (!isPublic && !data.canList)}
              aria-describedby="visibility-reason"
              className={`${outlineButton} ${small} mt-4`}
              onClick={() => visibility.mutate({ id: server.id, visibility: isPublic ? "private" : "public" })}
            >
              {isPublic ? "Make private" : "Make public"}<AdminTag feature="server_hosting" />
            </button>
            <p id="visibility-reason" className="mt-3 text-sm text-muted-foreground">
              {data.canList ? "Your plan includes a public listing." : `${server.planName} does not include a public listing. Plans that do cannot be bought yet.`}
            </p>
            <Outcome action={visibility} done="Listing updated." />
          </>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">Only the owner can change this.</p>
        )}
      </section>
    </div>
  );
}

export function LicensePanel({ data }: { data: ManageData }) {
  const rotate = useServerFn(rotateLicense);
  const queryClient = useQueryClient();
  const [license, setLicense] = useState<string | null>(null);
  const rotating = useMutation({
    mutationFn: rotate,
    onSuccess: (result) => {
      if (!result.ok) return;
      setLicense(result.license);
      void queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });
  if (data.role !== "owner") return <NoPermission>Only the owner manages this server's license and plan.</NoPermission>;
  const { server } = data;
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <section aria-labelledby="server-license" className={panel}>
        <h2 id="server-license" className="display text-2xl">
          License<AdminTag feature="server_hosting" />
        </h2>
        <p className="mt-3 break-all font-mono text-sm">{maskedLicense(server.licenseHint)}</p>
        {server.licenseIssuedAt ? <p className="mt-1 text-xs text-muted-foreground">Issued {new Date(server.licenseIssuedAt).toLocaleDateString("en-GB", { dateStyle: "medium" })}</p> : null}
        <p className="mt-3 text-sm text-muted-foreground">This license identifies your server to SIXM's cloud services. The current SIXM server does not check it yet; it is ready for when server connection support is released.</p>
        {license ? <div className="mt-4"><LicenseReveal license={license} /></div> : null}
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <button
              type="button"
              disabled={rotating.isPending}
              className={`${dangerButton} mt-4 ${small}`}
            >
              Replace license<AdminTag feature="server_hosting" />
            </button>
          </AlertDialogTrigger>
          <AlertDialogContent className="rounded-md border-border bg-card">
            <AlertDialogHeader><AlertDialogTitle>Replace this license?</AlertDialogTitle><AlertDialogDescription>The current license stops working immediately and a connected server is disconnected. The new one is shown once.</AlertDialogDescription></AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="rounded-md">Cancel</AlertDialogCancel>
              <AlertDialogAction
                className="rounded-md"
                onClick={() => rotating.mutate({ data: { id: server.id } })}
              >
                Replace license<AdminTag feature="server_hosting" />
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        {(rotating.data && !rotating.data.ok) || rotating.isError ? <div className="mt-4"><Notice tone="error">The license could not be replaced. Please try again.</Notice></div> : null}
      </section>
      <section aria-labelledby="server-billing" className={`${panel} h-fit`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="server-billing" className="display text-2xl">
            Plan and billing<AdminTag feature="server_hosting" />
          </h2>
          <StatusBadge status="Planned" />
        </div>
        <p className="mt-3 text-sm">This server is on <strong>{server.planName}</strong>.</p>
        <p className="mt-2 text-sm text-muted-foreground">Paid plans cannot be bought yet, so there is nothing to bill or change here.</p>
      </section>
    </div>
  );
}

export function ActivityPanel({ data }: { data: ManageData }) {
  if (!data.activity) return <NoPermission>You do not have permission to see this server's activity.</NoPermission>;
  if (!data.activity.length) return <div className={`${panel} max-w-xl`}><p className="text-muted-foreground">Nothing has happened on this server yet.</p></div>;
  return (
    <div className="overflow-x-auto border border-border">
      <table className="w-full min-w-[36rem] text-left text-sm">
        <caption className="sr-only">Activity from the last 90 days</caption>
        <thead className="eyebrow border-b border-border bg-card text-xs text-muted-foreground"><tr><th className="p-3 font-normal">When</th><th className="p-3 font-normal">What</th><th className="p-3 font-normal">By</th></tr></thead>
        <tbody>
          {data.activity.map((entry) => (
            <tr key={entry.id} className="border-b border-border last:border-0">
              <td className="whitespace-nowrap p-3 font-mono text-xs text-muted-foreground">{when(entry.at)}</td>
              <td className="p-3">{ACTIVITY_LABEL[entry.kind] ?? entry.kind}{entry.detail ? <span className="text-muted-foreground"> · {entry.detail}</span> : null}</td>
              <td className="p-3 text-muted-foreground">{entry.actor ?? (entry.kind.startsWith("agent") || entry.kind.startsWith("command_") && entry.kind !== "command_queued" ? "Server" : "Member")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export { AGENT_REASON };
