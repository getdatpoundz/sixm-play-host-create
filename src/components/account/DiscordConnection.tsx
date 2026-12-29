import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { BadgeCheck } from "lucide-react";
import { useState } from "react";

import { Notice } from "@/components/account/Fields";
import { discordKey, useDiscordState } from "@/components/account/useDiscordState";
import { DiscordButton } from "@/components/landing/Buttons";
import { outlineButton, primaryButton } from "@/components/marketplace/styles";
import type { DiscordReturn } from "@/lib/discord";
import { checkDiscord, disconnectDiscord, startDiscord } from "@/lib/discord.functions";
import { cn } from "@/lib/utils";

const quiet = "justify-self-start py-1 text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground disabled:opacity-60";

/** Shows only what the account can do next with Discord: join and connect, check again, or nothing. */
export function DiscordConnection({ userId, returnPath }: { userId: string; returnPath: DiscordReturn }) {
  const client = useQueryClient();
  const outcome = new URLSearchParams(useLocation().searchStr).get("discord");
  const navigate = useNavigate();
  const connect = useServerFn(startDiscord);
  const check = useServerFn(checkDiscord);
  const disconnect = useServerFn(disconnectDiscord);
  const [message, setMessage] = useState<string | null>(null);
  const [ownTab, setOwnTab] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const query = useDiscordState(userId);
  const mutation = useMutation({
    mutationFn: async (action: "connect" | "check" | "disconnect") => {
      if (action === "connect" && window.self !== window.top) { setOwnTab(true); return; }
      const result = action === "connect" ? await connect({ data: returnPath }) : action === "check" ? await check() : await disconnect();
      if ("url" in result && typeof result.url === "string") { window.location.assign(result.url); return; }
      // A check can also end in "not a member", so the status is read again before its message is shown.
      await Promise.all([client.invalidateQueries({ queryKey: discordKey(userId) }), client.invalidateQueries({ queryKey: ["tester"] })]);
      if (!result.ok) throw new Error(result.error);
    },
    onMutate: () => {
      setMessage(null);
      setLeaving(false);
      // The result of the last trip to Discord is old news once something new happens.
      if (outcome) void navigate({ to: "/account", search: {}, replace: true });
    },
    onError: (error) => setMessage(error instanceof Error ? error.message : "Discord could not be updated. Try again."),
  });
  const data = query.data;
  const busy = mutation.isPending;

  const checkButton = (
    <button type="button" className={quiet} disabled={busy} onClick={() => mutation.mutate("check")}>Check again</button>
  );
  const disconnectButton = (
    <button type="button" className={quiet} disabled={busy} onClick={() => setLeaving(true)}>Disconnect</button>
  );

  return (
    <div role="group" aria-label="Discord" className="grid gap-4">
      {query.isPending ? (
        <p className="text-sm text-muted-foreground">Checking Discord…</p>
      ) : query.isError ? (
        <>
          <Notice tone="error">Your Discord connection could not be loaded.</Notice>
          <button type="button" className={outlineButton} onClick={() => void query.refetch()}>Try again</button>
        </>
      ) : data?.member ? (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <p className="inline-flex items-center gap-2 text-sm">
            <BadgeCheck className="size-4 text-primary" aria-hidden="true" /> Connected and in the SIXM server
          </p>
          <div className="flex gap-4">{checkButton}{disconnectButton}</div>
        </div>
      ) : (
        <>
          <p className="text-secondary-text">
            {data?.linked
              ? "Your Discord is connected. Join the SIXM server, accept its rules, then check again."
              : "Join the SIXM server first, then connect the same Discord account."}
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <DiscordButton size="sm" className="min-h-12" />
            {data?.linked ? (
              <button type="button" className={cn(primaryButton, "min-h-12")} disabled={busy} onClick={() => mutation.mutate("check")}>Check again</button>
            ) : (
              <button type="button" className={cn(primaryButton, "min-h-12")} disabled={busy || !data?.configured} onClick={() => mutation.mutate("connect")}>Connect Discord</button>
            )}
          </div>
          {data?.linked ? (
            <div className="flex flex-wrap gap-x-4">
              <button type="button" className={quiet} disabled={busy} onClick={() => mutation.mutate("connect")}>Connect again or switch account</button>
              {disconnectButton}
            </div>
          ) : null}
          {data && !data.configured ? <p className="text-sm text-muted-foreground">Connecting is unavailable right now. Please try again later.</p> : null}
        </>
      )}
      {leaving ? (
        <div role="alertdialog" aria-labelledby="discord-leave" aria-describedby="discord-leave-text" className="grid gap-3 rounded-md border border-border bg-surface p-4">
          <p id="discord-leave" className="font-semibold">Disconnect Discord?</p>
          <p id="discord-leave-text" className="text-sm text-secondary-text">
            A ticket that needs Discord is paused until you connect again. You then get the same ticket back, never an extra one.
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" autoFocus className={outlineButton} onClick={() => setLeaving(false)}>Keep connected</button>
            <button type="button" className={outlineButton} onClick={() => mutation.mutate("disconnect")}>Disconnect Discord</button>
          </div>
        </div>
      ) : null}
      {outcome === "already-linked" ? (
        <Notice tone="error">That Discord account is already connected to another SIXM account. Disconnect it there first, or use a different one.</Notice>
      ) : outcome === "failed" ? (
        <Notice tone="error">Something went wrong and Discord was not connected. Try again.</Notice>
      ) : outcome === "cancelled" ? (
        <Notice tone="success">You cancelled on Discord. Nothing was changed.</Notice>
      ) : outcome === "connected" && data?.linked ? (
        <Notice tone="success">{data.member ? "Discord is connected." : "Discord is connected. Join the SIXM server to finish."}</Notice>
      ) : null}
      {ownTab ? (
        <p className="text-sm text-muted-foreground">
          Open this page in its own browser tab to connect Discord.{" "}
          <a className="text-primary underline underline-offset-4" href={returnPath} target="_blank" rel="noreferrer">Open page in a new tab</a>
        </p>
      ) : null}
      {message ? <Notice tone="error">{message}</Notice> : null}
    </div>
  );
}
