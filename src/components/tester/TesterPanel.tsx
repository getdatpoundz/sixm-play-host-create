import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Download, Loader2 } from "lucide-react";
import { useState, type ReactNode } from "react";

import { LoadingPanel, Notice } from "@/components/account/Fields";
import { outlineButton, primaryButton } from "@/components/marketplace/styles";
import { BetaTickets, DrawRules } from "@/components/tester/BetaTickets";
import { SignupSteps } from "@/components/tester/SignupSteps";
import type { useBetaState } from "@/components/tester/useBetaState";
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
    <div className="grid min-w-0 gap-5">
      <div>
        <p className="mb-1 text-sm font-medium text-secondary-text">Beta status</p>
        <h2 className="display text-3xl">{title}</h2>
      </div>
      {children}
    </div>
  );
}

const muted = "text-secondary-text";

export function TesterPanel({ userId, beta }: { userId: string; beta: ReturnType<typeof useBetaState> }) {
  const { data, isPending, isError, refetch, isFetching } = beta;

  if (isPending) return <LoadingPanel label="Checking beta access" />;
  if (isError || !data) {
    return (
      <div className="grid gap-4">
        <Notice tone="error">Beta access could not be checked. Try again.</Notice>
        <button type="button" disabled={isFetching} onClick={() => void refetch()} className={cn(outlineButton, "justify-self-start")}>
          Try again
        </button>
      </div>
    );
  }
  return <BetaAccess data={data} userId={userId} />;
}

/** What a signed-in account sees: its download, its remaining signup steps, or its tickets. */
export function BetaAccess({ data, userId }: { data: TesterState; userId: string }) {
  if (canDownloadBuild(data.access)) return <Approved state={data} />;
  if (data.access === "revoked") {
    return (
      <State title="Not approved">
        <p className={muted}>Beta access is not active for this account, so it is not part of the draw and the private build is not available to it.</p>
      </State>
    );
  }
  const tickets = data.tickets;
  if (!tickets) return <Notice tone="error">Your tickets could not be loaded. Reload the page to try again.</Notice>;
  if (tickets.selected) {
    return (
      <State title="You were selected">
        <p className={muted}>
          The SIXM team still needs to approve your access. Check back here for your download.
        </p>
        <BetaTickets progress={tickets} />
      </State>
    );
  }
  if (!tickets.complete) {
    return (
      <State title="Finish your signup">
        <p className={muted}>Complete these steps to get your ticket in the draw.</p>
        <SignupSteps userId={userId} tickets={tickets} nameIssue={data.nameIssue} />
        <DrawRules />
      </State>
    );
  }
  return (
    <State title="You're in the draw">
      {!tickets.needsDiscord ? (
        <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-secondary-text">
          {["Email verified", "Discord connected", "Server joined"].map((item) => (
            <li key={item} className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="size-4 text-primary" aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>
      ) : null}
      {data.access === "pending" ? (
        <p className={muted}>Your earlier beta request is still waiting for the SIXM team.</p>
      ) : null}
      <BetaTickets progress={tickets} />
      {tickets.needsName || tickets.needsDiscord ? (
        <details className="border-t border-border pt-5" open={Boolean(new URLSearchParams(typeof window === "undefined" ? "" : window.location.search).get("discord"))}>
          <summary className="cursor-pointer font-medium hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring">
            Reminder: {tickets.needsName && tickets.needsDiscord ? "add a display name and connect Discord" : tickets.needsName ? "add a display name" : "connect Discord"}
          </summary>
          <p className="my-3 text-sm text-muted-foreground">Your ticket is safe either way.</p>
          <SignupSteps userId={userId} tickets={tickets} nameIssue={data.nameIssue} />
        </details>
      ) : null}
      <DrawRules />
    </State>
  );
}

function Approved({ state }: { state: TesterState }) {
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
      title={admin ? "Build access (Admin)" : "You have beta access"}
    >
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
            Download SIXM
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
            Your personal download link expires after one minute. Please keep the file private.
          </p>
        </>
      ) : (
        <Notice tone="success">
          {TESTER_BUILD_NAME} is being prepared. Check back soon.
        </Notice>
      )}
    </State>
  );
}
