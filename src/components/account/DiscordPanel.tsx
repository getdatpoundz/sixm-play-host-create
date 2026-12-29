import { BadgeCheck, Clock } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { ChangeDiscord, DiscordOutcomeNotice, OwnTabNotice, quietButton } from "@/components/account/DiscordJoin";
import { Notice } from "@/components/account/Fields";
import { useDiscordActions } from "@/components/account/useDiscordActions";
import { useDiscordState } from "@/components/account/useDiscordState";
import { outlineButton } from "@/components/marketplace/styles";

/** The connection as it is now, and the way out of it. Connecting, joining, and changing account before joining, is part of "Complete your profile". */
export function DiscordPanel({ userId, hasBonus }: { userId: string; hasBonus: boolean }) {
  const { data, isPending, isError, refetch } = useDiscordState(userId);
  const { outcome, ownTab, busy, pending, error, run } = useDiscordActions(userId, "/account");
  const [leaving, setLeaving] = useState(false);
  // On a phone this panel is far down the page, so the answer to a change is brought into view.
  const panel = useRef<HTMLDivElement>(null);
  const answered = Boolean(outcome && data?.member);
  useEffect(() => {
    if (answered) panel.current?.scrollIntoView?.({ block: "center" });
  }, [answered]);

  if (isPending) return <p className="text-sm text-muted-foreground">Checking Discord…</p>;
  if (isError) {
    return (
      <p className="text-sm text-secondary-text">
        Could not be checked. <button type="button" className={quietButton} onClick={() => void refetch()}>Try again</button>
      </p>
    );
  }
  if (!data.linked) return <p className="text-sm text-secondary-text">Not connected</p>;

  return (
    <div ref={panel} role="group" aria-label="Discord" className="grid gap-3">
      {data.member ? (
        <>
          <p className="flex items-center gap-2 text-sm"><BadgeCheck className="text-primary" aria-hidden="true" />In the SIXM server</p>
          {data.role === "verified" ? (
            <p className="flex items-center gap-2 text-sm"><BadgeCheck className="text-primary" aria-hidden="true" />SIXM Verified role</p>
          ) : data.role === "pending" ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground"><Clock aria-hidden="true" />SIXM Verified role is on its way. We keep trying.</p>
          ) : null}
          <DiscordOutcomeNotice outcome={outcome} member />
          <ChangeDiscord name={data.name} busy={busy} onChange={() => { setLeaving(false); run("connect"); }} />
          {ownTab ? <OwnTabNotice path="/account" /> : null}
        </>
      ) : (
        <p className="text-sm text-secondary-text">{data.name ? `Connected as ${data.name}, not in the server yet` : "Connected, not in the server yet"}</p>
      )}
      <div className="flex flex-wrap gap-x-4">
        {data.member ? (
          <button type="button" className={quietButton} disabled={busy} onClick={() => { setLeaving(false); run("check"); }}>
            {pending === "check" ? "Checking…" : "Check again"}
          </button>
        ) : null}
        <button type="button" className={quietButton} disabled={busy} onClick={() => setLeaving(true)}>Disconnect</button>
      </div>
      {leaving ? (
        <div role="alertdialog" aria-labelledby="discord-leave" aria-describedby="discord-leave-text" className="grid gap-3 rounded-md border border-border bg-surface p-4">
          <p id="discord-leave" className="font-semibold">Disconnect Discord?</p>
          <p id="discord-leave-text" className="text-sm text-secondary-text">
            Your signup ticket stays.
            {hasBonus ? " Your Discord bonus ticket is paused until you connect again. You then get the same ticket back, never an extra one." : ""}
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" autoFocus className={outlineButton} onClick={() => setLeaving(false)}>Keep connected</button>
            <button type="button" className={outlineButton} onClick={() => { setLeaving(false); run("disconnect"); }}>Disconnect Discord</button>
          </div>
        </div>
      ) : null}
      {error ? <Notice tone="error">{error}</Notice> : null}
    </div>
  );
}
