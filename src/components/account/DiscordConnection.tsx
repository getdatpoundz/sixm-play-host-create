import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useLocation } from "@tanstack/react-router";
import { BadgeCheck } from "lucide-react";
import { useState } from "react";

import { Notice } from "@/components/account/Fields";
import { DiscordButton } from "@/components/landing/Buttons";
import { outlineButton, primaryButton } from "@/components/marketplace/styles";
import type { DiscordReturn } from "@/lib/discord";
import { checkDiscord, disconnectDiscord, getDiscordState, startDiscord } from "@/lib/discord.functions";
import { cn } from "@/lib/utils";

const quiet = "justify-self-start py-1 text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground disabled:opacity-60";

/** Shows only what the account can do next with Discord: join and connect, check again, or nothing. */
export function DiscordConnection({ userId, returnPath }: { userId: string; returnPath: DiscordReturn }) {
  const client = useQueryClient();
  const outcome = new URLSearchParams(useLocation().searchStr).get("discord");
  const load = useServerFn(getDiscordState);
  const connect = useServerFn(startDiscord);
  const check = useServerFn(checkDiscord);
  const disconnect = useServerFn(disconnectDiscord);
  const [message, setMessage] = useState<string | null>(null);
  const [ownTab, setOwnTab] = useState(false);
  const query = useQuery({ queryKey: ["discord", userId], queryFn: () => load(), staleTime: 60_000, retry: false });
  const mutation = useMutation({
    mutationFn: async (action: "connect" | "check" | "disconnect") => {
      if (action === "connect" && window.self !== window.top) { setOwnTab(true); return; }
      const result = action === "connect" ? await connect({ data: returnPath }) : action === "check" ? await check() : await disconnect();
      if (!result.ok) throw new Error(result.error);
      if ("url" in result && typeof result.url === "string") { window.location.assign(result.url); return; }
      await Promise.all([client.invalidateQueries({ queryKey: ["discord", userId] }), client.invalidateQueries({ queryKey: ["tester"] })]);
      const latest = client.getQueryData<{ member: boolean }>(["discord", userId]);
      if (action === "check" && latest?.member === false) throw new Error("We can’t see you in the SIXM server yet. Join it, accept the server rules and check again.");
    },
    onMutate: () => setMessage(null),
    onError: (error) => setMessage(error instanceof Error ? error.message : "Discord could not be updated. Try again."),
  });
  const data = query.data;
  const busy = mutation.isPending;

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
          <button type="button" className={quiet} disabled={busy} onClick={() => mutation.mutate("disconnect")}>Disconnect</button>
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
            <button type="button" className={quiet} disabled={busy} onClick={() => mutation.mutate("connect")}>Connect a different Discord account</button>
          ) : null}
          {data && !data.configured ? <p className="text-sm text-muted-foreground">Connecting is unavailable right now. Please try again later.</p> : null}
        </>
      )}
      {outcome === "already-linked" ? (
        <Notice tone="error">That Discord account is already connected to another SIXM account.</Notice>
      ) : outcome === "failed" || outcome === "cancelled" ? (
        <Notice tone="error">Discord was not connected. You can try again.</Notice>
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
