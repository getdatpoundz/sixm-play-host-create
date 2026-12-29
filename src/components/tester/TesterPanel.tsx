import { useMutation } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Download, Loader2 } from "lucide-react";
import { useState, type ReactNode } from "react";

import { useAuth } from "@/components/account/AuthProvider";
import { LoadingPanel, Notice } from "@/components/account/Fields";
import { outlineButton, primaryButton } from "@/components/marketplace/styles";
import { BetaStatus } from "@/components/tester/BetaStatus";
import { BetaTickets, DrawRules } from "@/components/tester/BetaTickets";
import { SignupSteps } from "@/components/tester/SignupSteps";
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
    <div className="grid gap-5">
      <h2 className="display text-3xl">{title}</h2>
      {children}
    </div>
  );
}

const muted = "text-secondary-text";

export function TesterPanel({ unified = false }: { unified?: boolean }) {
  const { status, user } = useAuth();
  if (status === "loading") return <LoadingPanel label="Checking your session" />;
  if (!user) {
    return (
      <State title="Get your ticket">
        <ol className="grid gap-3">
          {["Create your account", "Confirm your email", "Join and connect Discord"].map((step, index) => (
            <li key={step} className="flex items-center gap-3">
              <span className="grid size-7 shrink-0 place-items-center rounded-full border border-border text-sm font-semibold" aria-hidden="true">
                {index + 1}
              </span>
              {step}
            </li>
          ))}
        </ol>
        <div className="grid gap-3 sm:grid-cols-2">
          <Link to="/account" search={{ mode: "signup", next: "tester" }} className={cn(primaryButton, "min-h-12 text-base")}>
            Create an account
          </Link>
          <Link to="/account" search={{ next: "tester" }} className={cn(outlineButton, "min-h-12 text-base")}>
            Sign in
          </Link>
        </div>
        <DrawRules />
      </State>
    );
  }
  return <SignedIn userId={user.id} unified={unified} />;
}

function SignedIn({ userId, unified }: { userId: string; unified: boolean }) {
  const { data, isPending, isError, refetch, isFetching } = useBetaState(userId);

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
  return <BetaAccess data={data} userId={userId} unified={unified} />;
}

/** What a signed-in account sees: its download, its remaining signup steps, or its tickets. */
export function BetaAccess({ data, userId, unified = false }: { data: TesterState; userId: string; unified?: boolean }) {
  if (canDownloadBuild(data.access)) return <Approved state={data} userId={userId} />;
  if (data.access === "revoked") {
    return (
      <State title="Not approved">
        <p className={muted}>Beta access is not active for this account, so it is not part of the draw and the private build is not available to it.</p>
        <BetaStatus userId={userId} access={data.access} />
      </State>
    );
  }
  const tickets = data.tickets;
  if (!tickets) return <Notice tone="error">Your tickets could not be loaded. Reload the page to try again.</Notice>;
  if (tickets.selected) {
    return (
      <State title="You were selected">
        <p className={muted}>
          You do not have access yet. The SIXM team makes the final decision before the private build opens for your account. Check back here; we do not send a message.
        </p>
        <BetaStatus userId={userId} access={data.access} />
        <BetaTickets progress={tickets} />
      </State>
    );
  }
  if (!tickets.complete) {
    return (
      <State title="Finish your signup">
        <p className={muted}>Complete these steps to get your ticket in the draw.</p>
        <BetaStatus userId={userId} access={data.access} />
        <SignupSteps userId={userId} tickets={tickets} nameIssue={data.nameIssue} />
        <BetaTickets progress={tickets} />
        <DrawRules />
      </State>
    );
  }
  return (
    <State title="You're in the draw">
      <p className={muted}>
        {data.access === "pending"
          ? "Your earlier beta request is still waiting for the SIXM team, and your tickets are in the draw as well. This is not access yet."
          : "This is not access yet. Winners are picked at random and approved by the SIXM team."}
      </p>
      <BetaStatus userId={userId} access={data.access} />
      <BetaTickets progress={tickets} />
      {tickets.needsName || tickets.needsDiscord ? (
        <details className="border-t border-border pt-5" open={Boolean(new URLSearchParams(typeof window === "undefined" ? "" : window.location.search).get("discord"))}>
          <summary className="cursor-pointer font-medium hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring">
            Reminder: {tickets.needsName && tickets.needsDiscord ? "add a display name and connect Discord" : tickets.needsName ? "add a display name" : "connect Discord"}
          </summary>
          <p className="my-3 text-sm text-muted-foreground">Your ticket is safe either way.</p>
          {unified ? <p className="mt-3 text-sm text-muted-foreground">Update your profile and Discord in Your account.</p> : <SignupSteps userId={userId} tickets={tickets} nameIssue={data.nameIssue} />}
        </details>
      ) : null}
      <DrawRules />
    </State>
  );
}

function Approved({ state, userId }: { state: TesterState; userId: string }) {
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
      <BetaStatus userId={userId} access={state.access} />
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
