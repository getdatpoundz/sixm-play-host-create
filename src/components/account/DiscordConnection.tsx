import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useLocation } from "@tanstack/react-router";
import { useState } from "react";

import { Notice } from "@/components/account/Fields";
import { DiscordButton } from "@/components/landing/Buttons";
import { outlineButton, primaryButton } from "@/components/marketplace/styles";
import type { DiscordReturn } from "@/lib/discord";
import { checkDiscord, disconnectDiscord, getDiscordState, startDiscord } from "@/lib/discord.functions";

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
    },
    onMutate: () => setMessage(null),
    onError: (error) => setMessage(error instanceof Error ? error.message : "Discord could not be updated. Try again."),
  });
  const data = query.data;
  return (
    <section aria-label="Discord membership" className="grid gap-4 border border-border bg-surface p-5">
      <div>
        <h2 className="display text-2xl">Your Discord connection</h2>
        <p className="mt-2 text-sm text-muted-foreground">Connect your own Discord account so we can verify membership of the SIXM community. This does not change how you sign in.</p>
      </div>
      {query.isPending ? <p className="text-sm text-muted-foreground">Checking Discord connection…</p> : query.isError ? (
        <><Notice tone="error">Your Discord connection could not be loaded.</Notice><button type="button" className={outlineButton} onClick={() => void query.refetch()}>Try again</button></>
      ) : !data?.configured ? (
        <><p className="text-sm text-muted-foreground">Discord verification is being configured. Confirmed signups alone do not qualify for beta access.</p><button type="button" disabled className={primaryButton}>Connect Discord</button></>
      ) : (
        <>
          <p className="font-mono text-xs text-primary">{!data.linked ? "Not connected" : data.member ? "SIXM Discord membership verified" : "Connected · membership needs verification"}</p>
          {data.linked && !data.member ? <p className="text-sm text-muted-foreground">Join our Discord, complete any membership screening, then check again. If your connection has expired, reconnect Discord.</p> : null}
          <div className="flex flex-wrap gap-3">
            <button type="button" className={primaryButton} disabled={mutation.isPending} onClick={() => mutation.mutate("connect")}>{data.linked ? "Reconnect Discord" : "Connect Discord"}</button>
            {data.linked ? <><button type="button" className={outlineButton} disabled={mutation.isPending} onClick={() => mutation.mutate("check")}>Check membership</button><button type="button" className={outlineButton} disabled={mutation.isPending} onClick={() => mutation.mutate("disconnect")}>Disconnect Discord</button></> : null}
          </div>
        </>
      )}
      <DiscordButton size="sm" />
      {outcome === "already-linked" ? <Notice tone="error">That Discord account is already connected to another SIXM account.</Notice> : outcome === "failed" || outcome === "cancelled" ? <Notice tone="error">Discord linking did not finish. You can try connecting again.</Notice> : null}
      {ownTab ? <p className="text-sm text-muted-foreground">Open this page in its own browser tab to connect Discord. <a className="text-primary underline underline-offset-4" href={returnPath} target="_blank" rel="noreferrer">Open page in a new tab</a></p> : null}
      {message ? <Notice tone="error">{message}</Notice> : null}
      <p className="text-xs text-muted-foreground">Only five different invited accounts with confirmed email and verified Discord membership qualify for review. An admin still decides beta access.</p>
    </section>
  );
}