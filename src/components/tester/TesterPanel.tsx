import { useMutation, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Check, Clock, Copy, Download, Loader2, ShieldCheck, ShieldOff } from "lucide-react";
import { useState, type ReactNode } from "react";

import { useAuth } from "@/components/account/AuthProvider";
import { DiscordConnection } from "@/components/account/DiscordConnection";
import { LoadingPanel, Notice } from "@/components/account/Fields";
import { outlineButton, primaryButton } from "@/components/marketplace/styles";
import {
  TESTER_BUILD_META,
  TESTER_BUILD_NAME,
  canDownloadBuild,
  formatMiB,
  inviteLink,
  invitesLeft,
  type InviteProgress,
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
      <State title="Sign in to continue">
        <p className={muted}>
          Beta builds are limited to SIXM accounts approved by an admin. Sign in or create an account to
          get your personal invite link: five signups with confirmed email and verified SIXM Discord membership give you a chance at beta access.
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
      <DiscordConnection userId={userId} returnPath="/tester" />
      <div className="border-t border-border pt-6">
        {canDownloadBuild(data.access) ? (
          <Approved state={data} />
        ) : data.access === "pending" ? (
          <State icon={<Clock className="h-8 w-8 text-primary" aria-hidden="true" />} title="Waiting for review">
            <p className={muted}>
              Your account is waiting for an admin to approve or deny beta access. Five invited accounts must still have confirmed email and verified Discord membership when approval is checked. We do not send a message.
            </p>
            {data.invites ? <InviteCount progress={data.invites} /> : null}
          </State>
        ) : data.access === "revoked" ? (
          <State icon={<ShieldOff className="h-8 w-8 text-muted-foreground" aria-hidden="true" />} title="Not approved">
            <p className={muted}>Beta access is not active for this account, so the private build is not available to it.</p>
          </State>
        ) : data.invites ? (
          <Invite progress={data.invites} />
        ) : (
          <Notice tone="error">Your invite link could not be loaded. Reload the page to try again.</Notice>
        )}
      </div>
    </div>
  );
}

function InviteCount({ progress }: { progress: InviteProgress }) {
  const done = Math.min(progress.qualified, progress.required);
  return (
    <div className="grid gap-2">
      <ol className="flex gap-1.5" aria-hidden="true">
        {Array.from({ length: progress.required }, (_, index) => (
          <li key={index} className={cn("h-2 flex-1", index < done ? "bg-primary" : "bg-border")} />
        ))}
      </ol>
      <p className="font-mono text-xs text-muted-foreground" data-testid="invite-count">
        {progress.qualified} of {progress.required} qualified invites · {progress.confirmed} email-confirmed signups
      </p>
      {progress.recheck > 0 && progress.qualified < progress.required ? (
        <p className="text-xs text-muted-foreground" data-testid="invite-recheck">
          {progress.recheck === 1 ? "1 invited account is" : `${progress.recheck} invited accounts are`} waiting for a new Discord membership check. Checks run
          automatically when you open this page once five invites are possible; if Discord is slow, reload in a few minutes. An invite counts again as soon as its check succeeds.
        </p>
      ) : null}
    </div>
  );
}

function Invite({ progress }: { progress: InviteProgress }) {
  const link = inviteLink(progress.code);
  const left = invitesLeft(progress);
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  return (
    <State title={`Invite ${progress.required} people for a chance at beta access`}>
      <p className={muted}>
        Share your personal link. When {progress.required} people have created a SIXM account through it and
        confirmed their email and connected their Discord account to verify SIXM server membership, your account is sent to the SIXM team automatically. It is a chance, not a
        guarantee: an admin approves or denies every account.
      </p>
      <InviteCount progress={progress} />
      <div className="grid gap-2">
        <label htmlFor="invite-link" className="eyebrow text-xs text-foreground/80">
          Your invite link
        </label>
        <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
          <input
            id="invite-link"
            readOnly
            value={link}
            onFocus={(event) => event.currentTarget.select()}
            className="h-12 min-w-0 border border-input bg-background px-4 font-mono text-sm text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          />
          <button type="button" onClick={() => void copy()} className={cn(primaryButton, "shrink-0")}>
            {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
            {copied ? "Copied" : "Copy link"}
          </button>
        </div>
        {failed ? <p className="text-sm text-muted-foreground">Copying did not work here. Select the link and copy it yourself.</p> : null}
      </div>
      <p className="text-sm text-muted-foreground">
        {left === 1 ? "1 more qualified invite to go." : `${left} more qualified invites to go.`} Only new accounts
        that register through your link count, once both email and Discord membership are verified.
      </p>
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
      title={admin ? "Admin access" : "You have beta access"}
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
          Manage beta access and the build file
        </Link>
      ) : null}
    </State>
  );
}
