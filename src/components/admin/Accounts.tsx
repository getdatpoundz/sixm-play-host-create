import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Download, Search } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import { useAuth } from "@/components/account/AuthProvider";
import { LoadingPanel, Notice } from "@/components/account/Fields";
import { dangerButton, outlineButton, primaryButton } from "@/components/marketplace/styles";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import {
  ACCOUNT_FILTERS,
  ACCOUNT_PAGE_SIZE,
  DISCORD_FILTERS,
  FILTER_LABELS,
  PERIODS,
  PERIOD_LABELS,
  blockedReason,
  type AccountQuery,
  type AccountRow,
  type AdminAction,
} from "@/lib/admin";
import { accountAction, exportAccounts, listAccounts } from "@/lib/admin.functions";
import { formatDate } from "@/lib/marketplace";
import { cn } from "@/lib/utils";

/** Only the non-default values go into the address. */
export function accountSearch(query: AccountQuery) {
  return {
    ...(query.q ? { q: query.q } : {}),
    ...(query.filter !== "all" ? { filter: query.filter } : {}),
    ...(query.days ? { days: query.days } : {}),
    ...(query.page > 1 ? { page: query.page } : {}),
  };
}

const chip =
  "eyebrow border px-3 py-2 text-xs transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";
const chipOn = "border-primary bg-primary text-primary-foreground";
const chipOff = "border-border text-foreground/75 hover:border-foreground hover:text-foreground";
const small = "px-3 py-2 text-xs";

type Confirmed = Exclude<AdminAction, "reactivate" | "revoke_tester" | "deny_tester">;

const CONFIRM: Record<Confirmed, { title: string; text: string; button: string }> = {
  suspend: {
    title: "Suspend this account?",
    text: "The person can no longer sign in on the website or in the launcher. A session that is already open can keep working for up to an hour. You can reactivate the account at any time.",
    button: "Suspend account",
  },
  delete: {
    title: "Delete this account?",
    text: "The account and its download library are removed for good. This cannot be undone. The person can register again with the same email.",
    button: "Delete account",
  },
  grant_admin: {
    title: "Give admin access?",
    text: "This person will see every signup, can suspend and delete accounts, manage admins and review scripts.",
    button: "Make admin",
  },
  revoke_admin: {
    title: "Remove admin access?",
    text: "This person loses access to the admin panel and to script review.",
    button: "Remove admin",
  },
  grant_tester: {
    title: "Approve beta access?",
    text: "This person can download the private beta build. You can revoke access at any time. No message is sent.",
    button: "Approve beta access",
  },
};

/** A waiting request stands out; everyone else gets the quiet button. */
function primaryButtonFor(row: AccountRow) {
  return row.tester === "pending" ? primaryButton : outlineButton;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

function ExportButton({ query }: { query: AccountQuery }) {
  const run = useServerFn(exportAccounts);
  const [file, setFile] = useState<{ blob: Blob; count: number } | null>(null);
  const filterKey = `${query.q}|${query.filter}|${query.days}`;
  useEffect(() => setFile(null), [filterKey]);
  const prepare = useMutation({
    mutationFn: async () => {
      const result = await run({ data: { q: query.q, filter: query.filter, days: query.days } });
      if (!result.ok) throw new Error(result.error);
      return { blob: new Blob([result.csv], { type: "text/csv;charset=utf-8" }), count: result.count };
    },
    onSuccess: setFile,
  });

  // Two steps on purpose: browsers only allow a download straight after a click.
  if (file) {
    return (
      <button
        type="button"
        className={cn(primaryButton, small)}
        onClick={() => downloadBlob(file.blob, `sixm-signups-${new Date().toISOString().slice(0, 10)}.csv`)}
      >
        <Download className="h-4 w-4" aria-hidden="true" />
        Download CSV ({file.count}) (Admin)
      </button>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      {prepare.isError ? <span className="text-sm text-destructive">The export failed. Try again.</span> : null}
      <button type="button" disabled={prepare.isPending} className={cn(outlineButton, small)} onClick={() => prepare.mutate()}>
        {prepare.isPending ? "Preparing…" : "Export as CSV"} (Admin)
      </button>
    </div>
  );
}

export function Accounts({ query }: { query: AccountQuery }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const load = useServerFn(listAccounts);
  const act = useServerFn(accountAction);
  const { data, isPending, isError } = useQuery({
    queryKey: ["admin", "accounts", query],
    queryFn: () => load({ data: query }),
    placeholderData: keepPreviousData,
  });

  const [asking, setAsking] = useState<{ row: AccountRow; action: Confirmed } | null>(null);
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  const change = useMutation({
    mutationFn: async (input: { row: AccountRow; action: AdminAction }) => {
      const result = await act({ data: { userId: input.row.id, action: input.action } });
      if (!result.ok) throw new Error(result.error);
      return input;
    },
    onSuccess: async (input) => {
      setAsking(null);
      setMessage({ tone: "success", text: `Done: ${input.row.email} was updated.` });
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: (failure) => {
      setAsking(null);
      setMessage({ tone: "error", text: failure instanceof Error ? failure.message : "That did not work. Try again." });
    },
  });

  if (isPending) return <LoadingPanel label="Loading accounts" />;
  if (isError || !data) {
    return <Notice tone="error">The accounts could not load. Reload the page to try again.</Notice>;
  }

  const pages = Math.max(1, Math.ceil(data.total / ACCOUNT_PAGE_SIZE));
  const allowed = (row: AccountRow, action: AdminAction) =>
    blockedReason(action, { isSelf: row.id === user?.id, admin: row.admin, confirmed: row.confirmed, scripts: row.scripts, tester: row.tester }) === null;

  return (
    <section aria-labelledby="accounts-heading" className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="accounts-heading" className="display text-4xl">
          Signups ({data.total.toLocaleString("en-GB")}) (Admin)
        </h2>
        <ExportButton query={query} />
      </div>

      <SearchForm query={query} />

      <nav aria-label="Account status" className="flex flex-wrap gap-2">
        {ACCOUNT_FILTERS.map((filter) => (
          <Link
            key={filter}
            to="/admin"
            search={accountSearch({ ...query, filter, page: 1 })}
            aria-current={query.filter === filter ? "true" : undefined}
            className={cn(chip, query.filter === filter ? chipOn : chipOff)}
          >
            {FILTER_LABELS[filter]}
          </Link>
        ))}
      </nav>
      <nav aria-label="Discord" className="flex flex-wrap gap-2">
        {DISCORD_FILTERS.map((filter) => (
          <Link
            key={filter}
            to="/admin"
            search={accountSearch({ ...query, filter, page: 1 })}
            aria-current={query.filter === filter ? "true" : undefined}
            className={cn(chip, query.filter === filter ? chipOn : chipOff)}
          >
            {FILTER_LABELS[filter]} ({data.discord[filter].toLocaleString("en-GB")})
          </Link>
        ))}
      </nav>
      <nav aria-label="Registered" className="flex flex-wrap gap-2">
        {PERIODS.map((days) => (
          <Link
            key={days}
            to="/admin"
            search={accountSearch({ ...query, days, page: 1 })}
            aria-current={query.days === days ? "true" : undefined}
            className={cn(chip, query.days === days ? chipOn : chipOff)}
          >
            {PERIOD_LABELS[days]}
          </Link>
        ))}
      </nav>

      {message ? <Notice tone={message.tone}>{message.text}</Notice> : null}

      {data.items.length ? (
        <div className="overflow-x-auto border border-border bg-card">
          <table className="w-full min-w-[62rem] text-left text-sm">
            <thead className="border-b border-border">
              <tr className="eyebrow text-xs text-muted-foreground">
                <th scope="col" className="px-4 py-3 font-normal">Email</th>
                <th scope="col" className="px-4 py-3 font-normal">Registered</th>
                <th scope="col" className="px-4 py-3 font-normal">Status</th>
                <th scope="col" className="px-4 py-3 font-normal">Discord</th>
                <th scope="col" className="px-4 py-3 font-normal">Last sign-in</th>
                <th scope="col" className="px-4 py-3 font-normal">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.items.map((row) => (
                <tr key={row.id}>
                  <th scope="row" className="max-w-xs px-4 py-3 font-medium break-all">
                    {row.email}
                    {row.admin ? (
                      <span className="eyebrow ml-2 border border-primary px-1.5 py-0.5 rounded-sm text-xs text-primary">
                        Admin
                      </span>
                    ) : null}
                    {row.tester === "approved" ? (
                      <span className="eyebrow ml-2 border border-foreground/40 px-1.5 py-0.5 rounded-sm text-xs text-foreground">
                        Beta
                      </span>
                    ) : row.tester === "pending" ? (
                      <span className="eyebrow ml-2 border border-primary/60 px-1.5 py-0.5 rounded-sm text-xs text-primary">
                        {row.selected ? "Selected in draw" : "Beta request"}
                      </span>
                    ) : row.tester === "revoked" ? (
                      <span className="eyebrow ml-2 border border-border px-1.5 py-0.5 rounded-sm text-xs text-muted-foreground">
                        Beta denied
                      </span>
                    ) : null}
                    {row.invites || row.tester === "pending" ? <span className="ml-2 font-mono text-xs text-muted-foreground">{row.tickets ? `${row.tickets} ${row.tickets === 1 ? "ticket" : "tickets"} · ` : ""}{row.qualifiedInvites} qualified of {row.invites} email-confirmed referrals</span> : null}
                    {row.scripts ? <span className="ml-2 font-mono text-xs text-muted-foreground">{row.scripts} scripts</span> : null}
                  </th>
                  <td className="px-4 py-3 whitespace-nowrap text-foreground/85">{formatDate(row.registeredAt)}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {row.suspended ? (
                      <span className="text-destructive">Suspended</span>
                    ) : row.confirmed ? (
                      <span className="text-primary">Confirmed</span>
                    ) : (
                      <span className="text-muted-foreground">Not confirmed</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {row.discord ? (
                      <>
                        <span className={row.discord.member ? "text-primary" : undefined}>{row.discord.member ? "In the server" : "Connected, not in the server"}</span>
                        {row.discord.name ? <span className="block break-all text-foreground/85">{row.discord.name}</span> : null}
                        <span className="block text-xs whitespace-nowrap text-muted-foreground">Checked {formatDate(row.discord.checkedAt)}</span>
                      </>
                    ) : (
                      <span className="text-muted-foreground">Not connected</span>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-foreground/85">{row.lastSeenAt ? formatDate(row.lastSeenAt) : "Never"}</td>
                  <td className="px-4 py-3">
                    {row.id === user?.id ? (
                      <span className="text-muted-foreground">This is you</span>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {row.tester === "approved" ? (
                          <button type="button" disabled={change.isPending} className={cn(outlineButton, small)} onClick={() => change.mutate({ row, action: "revoke_tester" })}>
                            Revoke beta (Admin)
                          </button>
                        ) : row.tester === "pending" ? (
                          <button type="button" disabled={change.isPending || !allowed(row, "grant_tester")} className={cn(primaryButtonFor(row), small)} onClick={() => setAsking({ row, action: "grant_tester" })}>
                            Approve (Admin)
                          </button>
                        ) : null}
                        {row.tester === "pending" ? (
                          <button type="button" disabled={change.isPending} className={cn(outlineButton, small)} onClick={() => change.mutate({ row, action: "deny_tester" })}>
                            Deny (Admin)
                          </button>
                        ) : null}
                        {row.suspended ? (
                          <button type="button" disabled={change.isPending} className={cn(outlineButton, small)} onClick={() => change.mutate({ row, action: "reactivate" })}>
                            Reactivate (Admin)
                          </button>
                        ) : allowed(row, "suspend") ? (
                          <button type="button" className={cn(outlineButton, small)} onClick={() => setAsking({ row, action: "suspend" })}>
                            Suspend (Admin)
                          </button>
                        ) : null}
                        {row.admin ? (
                          <button type="button" className={cn(outlineButton, small)} onClick={() => setAsking({ row, action: "revoke_admin" })}>
                            Revoke admin access (Admin)
                          </button>
                        ) : allowed(row, "grant_admin") ? (
                          <button type="button" className={cn(outlineButton, small)} onClick={() => setAsking({ row, action: "grant_admin" })}>
                            Grant admin access (Admin)
                          </button>
                        ) : null}
                        {allowed(row, "delete") ? (
                          <button type="button" className={cn(dangerButton, small)} onClick={() => setAsking({ row, action: "delete" })}>
                            Delete (Admin)
                          </button>
                        ) : null}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="border border-border bg-surface p-6 text-muted-foreground">No accounts match this search.</p>
      )}

      {pages > 1 ? (
        <nav aria-label="Pages" className="flex items-center gap-3">
          {query.page > 1 ? (
            <Link to="/admin" search={accountSearch({ ...query, page: query.page - 1 })} className={cn(outlineButton, small)}>
              Previous
            </Link>
          ) : null}
          <span className="font-mono text-xs text-muted-foreground">
            Page {Math.min(query.page, pages)} of {pages}
          </span>
          {query.page < pages ? (
            <Link to="/admin" search={accountSearch({ ...query, page: query.page + 1 })} className={cn(outlineButton, small)}>
              Next
            </Link>
          ) : null}
        </nav>
      ) : null}

      <AlertDialog open={asking !== null} onOpenChange={(open) => (open ? undefined : setAsking(null))}>
        <AlertDialogContent className="rounded-md border-border bg-card">
          {asking ? (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle className="display text-3xl">{CONFIRM[asking.action].title}</AlertDialogTitle>
                <AlertDialogDescription>
                  <span className="block font-medium break-all text-foreground">{asking.row.email}</span>
                  <span className="mt-2 block">{CONFIRM[asking.action].text}</span>
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel className={cn(outlineButton, small, "mt-0 h-auto rounded-md")}>
                  Cancel
                </AlertDialogCancel>
                <button
                  type="button"
                  disabled={change.isPending}
                  className={cn(asking.action === "grant_admin" || asking.action === "grant_tester" ? primaryButton : dangerButton, small)}
                  onClick={() => change.mutate(asking)}
                >
                  {CONFIRM[asking.action].button} (Admin)
                </button>
              </AlertDialogFooter>
            </>
          ) : null}
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

function SearchForm({ query }: { query: AccountQuery }) {
  const navigate = useNavigate();
  const [text, setText] = useState(query.q);
  useEffect(() => setText(query.q), [query.q]);

  function submit(event: FormEvent) {
    event.preventDefault();
    void navigate({ to: "/admin", search: accountSearch({ ...query, q: text.trim(), page: 1 }) });
  }

  return (
    <form onSubmit={submit} role="search" className="flex max-w-xl gap-2">
      <label htmlFor="account-search" className="sr-only">
        Search by email or Discord name
      </label>
      <Input
        id="account-search"
        type="search"
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="Search by email or Discord name"
        className="h-12 rounded-md border-input bg-background px-4 text-base shadow-none md:text-base"
      />
      <button type="submit" className={cn(outlineButton, "shrink-0 px-4")} aria-label="Search">
        <Search className="h-4 w-4" aria-hidden="true" />
      </button>
    </form>
  );
}
