import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { getDiscordState } from "@/lib/discord.functions";

export const discordKey = (userId: string) => ["discord", userId] as const;

/** One shared read of the account's Discord connection, for the status rows and the actions. */
export function useDiscordState(userId: string) {
  const load = useServerFn(getDiscordState);
  return useQuery({ queryKey: discordKey(userId), queryFn: () => load(), staleTime: 60_000, retry: false });
}
