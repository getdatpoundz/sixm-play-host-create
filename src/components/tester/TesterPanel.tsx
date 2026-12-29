import { useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Download, Loader2 } from "lucide-react";
import { useState, type ReactNode } from "react";

import { LoadingPanel, Notice } from "@/components/account/Fields";
import { outlineButton, primaryButton } from "@/components/marketplace/styles";
import { BetaStatus } from "@/components/tester/BetaStatus";
import { DrawRules, Referrals, TicketTotal } from "@/components/tester/BetaTickets";
import { ProfileMilestone } from "@/components/tester/ProfileMilestone";
import { useBetaState } from "@/components/tester/useBetaState";
import {
  TESTER_BUILD_META,
  TESTER_BUILD_NAME,
  canDownloadBuild,
  formatMiB,
  type TesterState,
} from "@/lib/tester";
import { getTesterDownload } from "@/lib/tester.functions";
import { cn } from "@/lib/utils";

function State({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-5">
      <h2 className="display text-3xl">{title}</h2>
      {children}
    </section>
  );
}

const muted = "text-secondary-text";
const card = "min-w-0 rounded-md border border-border bg-card p-5 sm:p-8";

/** The beta side of the account page, in the order that matters for where the account stands. */
export function TesterPanel({ userId }: { userId: string }) {
  const { data, isPending, isError, refetch, isFetching } = useBetaState(userId);

  if (isPending) return <LoadingPanel label="Checking beta access" />;
  if (isError || !data) {
    return (
      <div className={cn(card, "grid gap-4")}>
        <Notice tone="error">Beta access could not be checked. Try again.</Notice>
        <button type="button" disabled={isFetching} onClick={() => void refetch()} className={cn(outlineButton, "justify-self-start")}>
          Try again
        </button>
      </div>
    );
  }
  return <BetaAccess data={data} userId={userId} />;
}

/** What a signed-in account sees: its download, its decision, or its profile, tickets and invites. */
export function BetaAccess({ data, userId }: { data: TesterState; userId: string }) {
  const { access, tickets } = data;
  const milestone = (reward: boolean) =>
    tickets ? <div className={card}><ProfileMilestone userId={userId} tickets={tickets} reward={reward} /></div> : null;
  if (canDownloadBuild(access)) {
    return (
      <>
        <div className={card}><Approved state={data} userId={userId} entered={tickets?.entered ?? false} /></div>
        {milestone(false)}
      </>
    );
  }
  if (access === "revoked") {
    return (
      <>
        <div className={card}>
          <State title="Not approved">
            <p className={muted}>Beta access is not active for this account, so it is not part of the draw and the private build is not available to it.</p>
            <BetaStatus userId={userId} access={access} entered={false} />
          </State>
        </div>
        {milestone(false)}
      </>
    );
  }
  if (!tickets) return <div className={card}><Notice tone="error">Your tickets could not be loaded. Reload the page to try again.</Notice></div>;
  return (
    <>
      {tickets.selected ? (
        <div className={card}>
          <State title="You were selected">
            <p className={muted}>
              You do not have access yet. The SIXM team makes the final decision before the private build opens for your account. Check back here; we do not send a message.
            </p>
          </State>
        </div>
      ) : null}
      {milestone(!tickets.selected)}
      <div className={cn(card, "grid gap-8 [&>*+*]:border-t [&>*+*]:border-border [&>*+*]:pt-8")}>
        <TicketTotal progress={tickets} />
        <Referrals progress={tickets} />
        {tickets.selected ? (
          <BetaStatus userId={userId} access={access} entered={false} />
        ) : (
          <State title={tickets.entered ? "You're in the draw" : "Not in the draw"}>
            <p className={muted}>
              {access === "pending"
                ? "Your earlier beta request is still waiting for the SIXM team, and your tickets are in the early beta draw as well. This is not access yet, but everyone will get access to the beta later on."
                : "Your tickets are for early beta access. Winners are picked at random and approved by the SIXM team. This is not access yet, but everyone will get access to the beta later on."}
            </p>
            <BetaStatus userId={userId} access={access} entered={tickets.entered} />
            <DrawRules bonus={tickets.bonusEnabled} />
          </State>
        )}
      </div>
    </>
  );
}

function Approved({ state, userId, entered }: { state: TesterState; userId: string; entered: boolean }) {
  const start = useServerFn(getTesterDownload);
  const [error, setError] = useState<string | null>(null);
  const download = useMutation({
    mutationFn: () => start(),
    onSuccess: (result) => {
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setError(null);
      window.location.assign(result.url);
    },
    onError: () => setError("The download could not be started. Try again."),
  });
  const admin = state.access === "admin";
  const release = state.release;

  return (
    <State
      title={admin ? "Build access (Admin)" : "Access granted"}
    >
      <BetaStatus userId={userId} access={state.access} entered={entered} />
      {state.fileReady ? (
        <>
          <button
            type="button"
            disabled={download.isPending}
            onClick={() => download.mutate()}
            aria-describedby="tester-build"
            className={cn(primaryButton, "w-full px-7 py-5 text-lg")}
          >
            {download.isPending ? (
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="h-5 w-5" aria-hidden="true" />
            )}
            Download for Windows
          </button>
          <p id="tester-build" className="font-mono text-xs text-muted-foreground">
            {release
              ? `SIXM Alpha ${release.version} · Windows x64 · ${formatMiB(release.bytes)} · Unsigned alpha`
              : `SIXM ${TESTER_BUILD_META} · Unsigned alpha`}
          </p>
          {error ? <Notice tone="error">{error}</Notice> : null}
          {release ? (
            <>
              <details className="text-sm">
              <summary className="cursor-pointer font-medium hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring">File details</summary>
              <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_minmax(0,1fr)]">
                <dt className="eyebrow text-xs text-muted-foreground">Version</dt>
                <dd className="font-mono text-xs">{release.version}</dd>
                <dt className="eyebrow text-xs text-muted-foreground">Size</dt>
                <dd className="font-mono text-xs">{release.bytes.toLocaleString("en-GB")} bytes</dd>
                <dt className="eyebrow text-xs text-muted-foreground">SHA-256</dt>
                <dd className="font-mono text-xs break-all">{release.sha256}</dd>
              </dl>
              </details>
              <p className="text-foreground/85">
                Extract once to a new folder, launch <span className="font-mono text-sm">SIXM.exe</span> and sign
                in. Future updates download after sign-in and apply at next launch.
              </p>
            </>
          ) : (
          <ol className="grid list-decimal gap-2 pl-5 text-foreground/85 marker:text-primary">
            <li>Extract all files from the ZIP.</li>
            <li>
              Start <span className="font-mono text-sm">SIXM.exe</span>.
            </li>
            <li>
              Choose <span className="font-medium text-foreground">Play</span>, then{" "}
              <span className="font-medium text-foreground">Host room</span> or{" "}
              <span className="font-medium text-foreground">Join by code</span>.
            </li>
          </ol>
          )}
          <p className="text-sm text-muted-foreground">
            This is an unsigned alpha build for testing. The download link is personal and expires after a
            minute; please do not share the file.
          </p>
        </>
      ) : (
        <Notice tone="success">
          {TESTER_BUILD_NAME} is not available for download yet. The file is being prepared; check back
          soon.
        </Notice>
      )}
      {admin ? (
        <Link to="/admin" className="justify-self-start text-sm font-medium text-primary underline underline-offset-4 hover:text-foreground">
          Manage beta access and the build file (Admin)
        </Link>
      ) : null}
    </State>
  );
}
