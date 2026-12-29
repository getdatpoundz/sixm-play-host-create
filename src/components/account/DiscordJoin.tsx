import { Loader2 } from "lucide-react";
import { useEffect, useRef } from "react";

import { Notice } from "@/components/account/Fields";
import { useDiscordActions } from "@/components/account/useDiscordActions";
import { useDiscordState } from "@/components/account/useDiscordState";
import { DiscordIcon } from "@/components/landing/Buttons";
import { outlineButton } from "@/components/marketplace/styles";
import type { DiscordOutcome, DiscordReturn } from "@/lib/discord";
import { DISCORD_URL } from "@/lib/site";
import { cn } from "@/lib/utils";

const blue =
  "inline-flex min-h-14 items-center justify-center gap-3 rounded-md bg-discord px-6 py-3 text-lg font-semibold text-discord-foreground transition-[filter] hover:brightness-110 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-60";
export const quietButton =
  "justify-self-start py-1 text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60";

const OUTCOMES: Record<DiscordOutcome, { tone: "error" | "success"; text: string }> = {
  connected: { tone: "success", text: "Discord is connected. Join the SIXM server to finish." },
  unchanged: { tone: "success", text: "You chose the same Discord account, so nothing changed. To use another, switch account on Discord before you approve." },
  cancelled: { tone: "success", text: "You cancelled on Discord. Nothing was changed. You can try again whenever you like." },
  failed: { tone: "error", text: "Something went wrong and nothing was changed. Try again." },
  "already-linked": { tone: "error", text: "That Discord account is already connected to another SIXM account, so nothing was changed. Use a different one, or disconnect it there first." },
  rules: { tone: "success", text: "You’re in the SIXM server. Accept its rules in Discord, then check again." },
  banned: { tone: "error", text: "This Discord account can’t join the SIXM server. Change Discord account to use another one." },
  "server-limit": { tone: "error", text: "Your Discord account is in the maximum number of servers. Leave one, then try again." },
  "not-joined": { tone: "error", text: "Discord is connected, but we couldn’t add you to the server. Open the invite, join, then check again." },
  unverified: { tone: "error", text: "Discord is connected, but your membership couldn’t be checked right now. Check again in a moment." },
};

export function DiscordOutcomeNotice({ outcome, member }: { outcome: DiscordOutcome | null; member: boolean }) {
  if (!outcome) return null;
  const { tone, text } = outcome === "connected" && member ? { tone: "success" as const, text: "Discord is connected." } : OUTCOMES[outcome];
  return <Notice tone={tone}>{text}</Notice>;
}

/** Which Discord account is linked, and one press to use another. The current one stays until the new one is approved. */
export function ChangeDiscord({ name, busy, onChange }: { name: string | null; busy: boolean; onChange: () => void }) {
  return (
    <div className="grid gap-1 text-sm">
      <p className="min-w-0 break-words">{name ? <>Connected as <strong className="font-semibold">{name}</strong></> : "Discord account connected"}</p>
      <button type="button" className={quietButton} disabled={busy} onClick={onChange}>Change Discord account</button>
      <p className="text-muted-foreground">Discord uses the account you’re logged in to there. Switch account on Discord before you approve.</p>
    </div>
  );
}

export function OwnTabNotice({ path }: { path: string }) {
  return (
    <p role="status" className="text-sm text-muted-foreground">
      Discord opens only in its own browser tab.{" "}
      <a className="text-primary underline underline-offset-4" href={path} target="_blank" rel="noreferrer">Open page in a new tab</a>
    </p>
  );
}

const RECHECK_MS = 10_000;

/** Connect for people already in the SIXM server, join for everyone else. Gone once the member is in. */
export function DiscordJoin({ userId, returnPath }: { userId: string; returnPath: Exclude<DiscordReturn, "/tester"> }) {
  const { data, isPending, isError, refetch } = useDiscordState(userId);
  const { outcome, ownTab, busy, pending, error, run } = useDiscordActions(userId, returnPath);

  // Joining or accepting the rules happens in Discord, so the answer is looked up when the member comes back.
  const waiting = Boolean(data?.linked && !data.member) && !busy;
  const checkNow = useRef(() => {});
  const lastCheck = useRef(0);
  useEffect(() => {
    checkNow.current = () => {
      if (!waiting || Date.now() - lastCheck.current < RECHECK_MS) return;
      lastCheck.current = Date.now();
      run("check");
    };
  });
  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === "visible") checkNow.current(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  if (isPending) return <p role="status" className="text-sm text-muted-foreground">Checking Discord…</p>;
  if (isError) {
    return (
      <div className="grid gap-3">
        <Notice tone="error">Your Discord connection could not be loaded.</Notice>
        <button type="button" className={outlineButton} onClick={() => void refetch()}>Try again</button>
      </div>
    );
  }
  if (data.member) return null;

  const icon = (action: "connect" | "join") => (pending === action ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <DiscordIcon className="size-6" />);
  // Without the bot nobody can be added from here, so the invite is opened instead.
  const opensInvite = !data.configured || !data.joins;
  const joinLook = data.linked || !data.configured ? blue : cn(outlineButton, "min-h-14 gap-3 px-6 py-3 text-lg");
  const joinButton = opensInvite ? (
    <a href={DISCORD_URL} target="_blank" rel="noreferrer" className={joinLook}><DiscordIcon className="size-6" />Join Discord</a>
  ) : (
    <button type="button" className={joinLook} disabled={busy} onClick={() => run("join")}>{icon("join")}Join Discord</button>
  );

  return (
    <div role="group" aria-label="Discord" className="grid gap-3">
      <DiscordOutcomeNotice outcome={outcome} member={false} />
      {!data.configured ? (
        <>
          {joinButton}
          <p className="text-sm text-secondary-text">Connecting to SIXM is unavailable right now. Come back here after joining.</p>
        </>
      ) : !data.linked ? (
        <div className="grid gap-5 sm:grid-cols-2 sm:gap-4">
          <div className="grid content-start gap-2">
            <p className="text-sm font-medium">Already in the SIXM server?</p>
            <button type="button" className={blue} disabled={busy} onClick={() => run("connect")}>{icon("connect")}Connect Discord</button>
            <p className="text-sm text-secondary-text">We confirm your membership right away.</p>
          </div>
          <div className="grid content-start gap-2">
            <p className="text-sm font-medium">New to the server?</p>
            {joinButton}
            <p className="text-sm text-secondary-text">{opensInvite ? "Join first, then come back and connect." : "Joins the server and connects your account."}</p>
          </div>
        </div>
      ) : outcome !== "rules" ? (
        <>
          {joinButton}
          <p className="text-sm text-secondary-text">Join the server and accept its rules. We check again when you come back here.</p>
        </>
      ) : null}
      {data.linked ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            {opensInvite ? null : <a href={DISCORD_URL} target="_blank" rel="noreferrer" className={cn(outlineButton, "min-h-12")}>Open SIXM in Discord</a>}
            <button type="button" className={cn(outlineButton, "min-h-12")} disabled={busy} onClick={() => run("check")}>
              {pending === "check" ? "Checking…" : "Check again"}
            </button>
          </div>
          <ChangeDiscord name={data.name} busy={busy || !data.configured} onChange={() => run("connect")} />
        </>
      ) : null}
      {ownTab ? <OwnTabNotice path={returnPath} /> : null}
      {error ? <Notice tone="error">{error}</Notice> : null}
    </div>
  );
}
