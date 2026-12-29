import { Loader2 } from "lucide-react";

import { Notice } from "@/components/account/Fields";
import { useDiscordActions } from "@/components/account/useDiscordActions";
import { useDiscordState } from "@/components/account/useDiscordState";
import { DiscordButton, DiscordIcon } from "@/components/landing/Buttons";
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
  cancelled: { tone: "success", text: "You cancelled on Discord. Nothing was changed. You can try again whenever you like." },
  failed: { tone: "error", text: "Something went wrong and Discord was not connected. Try again." },
  "already-linked": { tone: "error", text: "That Discord account is already connected to another SIXM account. Disconnect it there first, or use a different one." },
  rules: { tone: "success", text: "You’re in the SIXM server. Accept its rules in Discord, then check again." },
  banned: { tone: "error", text: "This Discord account can’t join the SIXM server. Disconnect it and use another one." },
  "server-limit": { tone: "error", text: "Your Discord account is in the maximum number of servers. Leave one, then try again." },
  "not-joined": { tone: "error", text: "Discord is connected, but we couldn’t add you to the server. Open the invite, join, then check again." },
  unverified: { tone: "error", text: "Discord is connected, but your membership couldn’t be checked right now. Check again in a moment." },
};

export function DiscordOutcomeNotice({ outcome, member }: { outcome: DiscordOutcome | null; member: boolean }) {
  if (!outcome) return null;
  const { tone, text } = outcome === "connected" && member ? { tone: "success" as const, text: "Discord is connected." } : OUTCOMES[outcome];
  return <Notice tone={tone}>{text}</Notice>;
}

/** The next step towards the SIXM server. Finished steps are never asked for again. */
export function DiscordJoin({ userId, returnPath }: { userId: string; returnPath: Exclude<DiscordReturn, "/tester"> }) {
  const { data, isPending, isError, refetch } = useDiscordState(userId);
  const { outcome, ownTab, busy, pending, error, run } = useDiscordActions(userId, returnPath);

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

  const icon = pending === "connect" ? <Loader2 className="size-5 animate-spin" aria-hidden="true" /> : <DiscordIcon className="size-6" />;
  const invite = (
    <a href={DISCORD_URL} target="_blank" rel="noreferrer" className={cn(outlineButton, "min-h-12")}>Open SIXM in Discord</a>
  );
  const checkAgain = (
    <button type="button" className={cn(outlineButton, "min-h-12")} disabled={busy} onClick={() => run("check")}>
      {pending === "check" ? "Checking…" : "Check again"}
    </button>
  );

  return (
    <div role="group" aria-label="Connect Discord" className="grid gap-3">
      <DiscordOutcomeNotice outcome={outcome} member={false} />
      {data.joins ? (
        <>
          {outcome !== "rules" ? (
            <button type="button" className={blue} disabled={busy} onClick={() => run("connect")}>
              {icon}
              {data.linked ? "Join SIXM Discord" : "Connect & Join Discord"}
            </button>
          ) : null}
          {data.linked ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {invite}
              {checkAgain}
            </div>
          ) : null}
        </>
      ) : data.linked ? (
        <>
          <p className="text-sm text-secondary-text">Your Discord is connected. Join the SIXM server, accept its rules, then check again.</p>
          <a href={DISCORD_URL} target="_blank" rel="noreferrer" className={blue}><DiscordIcon className="size-6" />Join SIXM Discord</a>
          {checkAgain}
          <button type="button" className={quietButton} disabled={busy} onClick={() => run("connect")}>Connect Discord again</button>
        </>
      ) : (
        <>
          <p className="text-sm text-secondary-text">
            {data.configured ? "Join the SIXM server first, then connect the same Discord account." : "Connecting is unavailable right now. You can join the server and connect later."}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <DiscordButton className="min-h-14" />
            <button type="button" className={blue} disabled={busy || !data.configured} onClick={() => run("connect")}>{icon}Connect Discord</button>
          </div>
        </>
      )}
      {ownTab ? (
        <p role="status" className="text-sm text-muted-foreground">
          Discord opens only in its own browser tab.{" "}
          <a className="text-primary underline underline-offset-4" href={returnPath} target="_blank" rel="noreferrer">Open page in a new tab</a>
        </p>
      ) : null}
      {error ? <Notice tone="error">{error}</Notice> : null}
    </div>
  );
}
