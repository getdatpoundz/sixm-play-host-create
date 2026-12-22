import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Clock, Download, Loader2, ShieldCheck, ShieldOff } from "lucide-react";
import { useState, type ReactNode } from "react";

import { useAuth } from "@/components/account/AuthProvider";
import { LoadingPanel, Notice } from "@/components/account/Fields";
import { outlineButton, primaryButton } from "@/components/marketplace/styles";
import { TESTER_BUILD_META, TESTER_BUILD_NAME, canDownloadBuild, formatMiB, type TesterState } from "@/lib/tester";
import { getTesterDownload, getTesterState, requestTesterAccess } from "@/lib/tester.functions";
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
          Tester builds are limited to SIXM accounts approved by an admin. Sign in or create an account,
          then request access here.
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
  const queryClient = useQueryClient();
  const load = useServerFn(getTesterState);
  const ask = useServerFn(requestTesterAccess);
  const key = ["tester", "state", userId];
  const { data, isPending, isError, refetch, isFetching } = useQuery({ queryKey: key, queryFn: () => load() });
  const [error, setError] = useState<string | null>(null);

  const request = useMutation({
    mutationFn: () => ask(),
    onSuccess: async (result) => {
      setError(result.ok ? null : result.error);
      await queryClient.invalidateQueries({ queryKey: ["tester"] });
    },
    onError: () => setError("The request could not be sent. Try again."),
  });

  if (isPending) return <LoadingPanel label="Checking tester access" />;
  if (isError || !data) {
    return (
      <div className="grid gap-4">
        <Notice tone="error">Tester access could not be checked. Try again.</Notice>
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
      <div className="border-t border-border pt-6">
        {canDownloadBuild(data.access) ? (
          <Approved state={data} />
        ) : data.access === "pending" ? (
          <State icon={<Clock className="h-8 w-8 text-primary" aria-hidden="true" />} title="Request received">
            <p className={muted}>
              Your request is waiting for an admin to review it. There is nothing else to do: come back to
              this page to see the result. We do not send a message.
            </p>
          </State>
        ) : data.access === "revoked" ? (
          <State icon={<ShieldOff className="h-8 w-8 text-muted-foreground" aria-hidden="true" />} title="Not approved">
            <p className={muted}>Tester access is not active for this account, so the tester build is not available to it.</p>
          </State>
        ) : (
          <State title="No tester access yet">
            <p className={muted}>
              Registering does not include tester access. You can ask for it once; an admin reviews every
              request.
            </p>
            {error ? <Notice tone="error">{error}</Notice> : null}
            <button type="button" disabled={request.isPending} onClick={() => request.mutate()} className={cn(primaryButton, "justify-self-start")}>
              {request.isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
              Request tester access
            </button>
          </State>
        )}
      </div>
    </div>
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
      title={admin ? "Admin access" : "You are an approved tester"}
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
          Manage testers and the build file
        </Link>
      ) : null}
    </State>
  );
}
