import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";

import { discordKey } from "@/components/account/useDiscordState";
import { discordOutcome, type DiscordReturn } from "@/lib/discord";
import { checkDiscord, disconnectDiscord, startDiscord } from "@/lib/discord.functions";

/** connect links an account; join also adds it to the SIXM server. */
type Action = "connect" | "join" | "check" | "disconnect";

/** What a member can do with Discord, shared by the welcome steps and the account page. */
export function useDiscordActions(userId: string, returnPath: DiscordReturn) {
  const client = useQueryClient();
  const navigate = useNavigate();
  const outcome = discordOutcome(new URLSearchParams(useLocation().searchStr).get("discord"));
  const connect = useServerFn(startDiscord);
  const check = useServerFn(checkDiscord);
  const disconnect = useServerFn(disconnectDiscord);
  const [ownTab, setOwnTab] = useState(false);
  const mutation = useMutation({
    mutationFn: async (action: Action) => {
      const mode = action === "connect" || action === "join" ? action : null;
      if (mode && window.self !== window.top) {
        setOwnTab(true);
        return;
      }
      const result = mode ? await connect({ data: { returnPath, mode } }) : action === "check" ? await check() : await disconnect();
      if ("url" in result && typeof result.url === "string") {
        window.location.assign(result.url);
        return;
      }
      // A check can also end in "not a member", so the status is read again before its message is shown.
      await Promise.all([client.invalidateQueries({ queryKey: discordKey(userId) }), client.invalidateQueries({ queryKey: ["tester"] })]);
      if (!result.ok) throw new Error(result.error);
    },
    onMutate: () => {
      // The result of the last trip to Discord is old news once something new happens.
      if (outcome) void navigate({ to: returnPath, search: {}, replace: true });
    },
  });
  return {
    outcome,
    ownTab,
    busy: mutation.isPending,
    pending: mutation.isPending ? mutation.variables : null,
    error: mutation.isError ? mutation.error.message || "Discord could not be updated. Try again." : null,
    run: (action: Action) => mutation.mutate(action),
  };
}
