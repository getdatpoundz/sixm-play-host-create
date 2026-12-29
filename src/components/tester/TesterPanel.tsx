import { useMutation, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Clock, Download, Loader2, ShieldCheck, ShieldOff, Ticket } from "lucide-react";
import { useState, type ReactNode } from "react";

import { useAuth } from "@/components/account/AuthProvider";
import { DiscordConnection } from "@/components/account/DiscordConnection";
import { LoadingPanel, Notice } from "@/components/account/Fields";
import { outlineButton, primaryButton } from "@/components/marketplace/styles";
import { BetaTickets } from "@/components/tester/BetaTickets";
import {
  TESTER_BUILD_META,
  TESTER_BUILD_NAME,
  canDownloadBuild,
  formatMiB,
  type TesterState,
} from "@/lib/tester";
import { getTesterDownload, getTesterState } from "@/lib/tester.functions";
import { cn } from "@/lib/utils";

function State({ icon, title, children }: { icon?: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="grid gap-4">
      {icon}
      <h2 className="display text-3xl">{title}</h2>
      {children}
    </div>
  );
}

const muted = "text-foreground/80";

export function TesterPanel() {
  const { status, user } = useAuth();
  if (status === "loading") return <LoadingPanel label="Checking your session" />;
  if (!user) {
    return (
      <State title="Get your ticket">
        <p className={muted}>
          Create and confirm your SIXM account to get one ticket in the beta draw. No invites needed. Your
          personal link adds one more ticket for each new account that confirms its email and verifies its SIXM Discord membership.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link to="/account" search={{ next: "tester" }} className={primaryButton}>
            Sign in
          </Link>
          <Link to="/account" search={{ mode: "signup", next: "tester" }} className={outlineButton}>
            Create an account
          </Link>
        </div>
      </State>
    );
  }
  return <SignedIn userId={user.id} email={user.email ?? ""} />;
}

function SignedIn({ userId, email }: { userId: string; email: string }) {
  const load = useServerFn(getTesterState);
  const key = ["tester", "state", userId];
  const { data, isPending, isError, refetch, isFetching } = useQuery({ queryKey: key, queryFn: () => load() });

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

  return (
    <div className="grid gap-6">
      <p className="text-sm text-muted-foreground">
        Signed in as <span className="break-all font-medium text-foreground">{email}</span>
      </p>
      <BetaAccess data={data} />
      <div className="border-t border-border pt-6">
        <DiscordConnection userId={userId} returnPath="/tester" />
      </div>
    </div>
  );
}

/** What a signed-in account sees for its beta decision, tickets and download. */
export function BetaAccess({ data }: { data: TesterState }) {
  if (canDownloadBuild(data.access)) return <Approved state={data} />;
  if (data.access === "revoked") {
    return (
      <State icon={<ShieldOff className="h-8 w-8 text-muted-foreground" aria-hidden="true" />} title="Not approved">
        <p className={muted}>Beta access is not active for this account, so it is not part of the draw and the private build is not available to it.</p>
      </State>
    );
  }
  if (!data.tickets) return <Notice tone="error">Your tickets could not be loaded. Reload the page to try again.</Notice>;
  const selected = data.tickets.selected;
  return (
    <State
      icon={selected ? <Clock className="h-8 w-8 text-primary" aria-hidden="true" /> : <Ticket className="h-8 w-8 text-primary" aria-hidden="true" />}
      title={selected ? "You were selected" : "You're in the draw"}
    >
      <p className={muted}>
        {selected
          ? "Your ticket was drawn. The SIXM team makes the final decision before the private build opens for your account. Check back here; we do not send a message."
          : data.access === "pending"
            ? "Your earlier beta request is still waiting for the SIXM team, and your tickets are in the draw as well."
            : "Your confirmed account is entered. Winners are picked at random, and more tickets improve your chances."}
      </p>
      <BetaTickets progress={data.tickets} />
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
      icon={<ShieldCheck className="h-8 w-8 text-primary" aria-hidden="true" />}
      title={admin ? "Build access (admin)" : "You have beta access"}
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
              <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_minmax(0,1fr)]">
                <dt className="eyebrow text-xs text-muted-foreground">Version</dt>
                <dd className="font-mono text-xs">{release.version}</dd>
                <dt className="eyebrow text-xs text-muted-foreground">Size</dt>
                <dd className="font-mono text-xs">{release.bytes.toLocaleString("en-GB")} bytes</dd>
                <dt className="eyebrow text-xs text-muted-foreground">SHA-256</dt>
                <dd className="font-mono text-xs break-all">{release.sha256}</dd>
              </dl>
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
          Manage beta access and the build file (admin)
        </Link>
      ) : null}
    </State>
  );
}
