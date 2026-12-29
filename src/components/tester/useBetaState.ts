import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { profileKey } from "@/components/account/useProfile";
import { getTesterState } from "@/lib/tester.functions";

/** The account's beta status. Loading it also saves the name chosen at signup, so the profile is read again. */
export function useBetaState(userId: string) {
  const client = useQueryClient();
  const load = useServerFn(getTesterState);
  return useQuery({
    queryKey: ["tester", "state", userId],
    // Several parts of the page read this. After a failure only "Try again" asks again, never a part that appears.
    retryOnMount: false,
    queryFn: async () => {
      const state = await load();
      const profile = client.getQueryData<{ displayName: string | null }>(profileKey(userId));
      if (state.tickets && !state.tickets.needsName && profile?.displayName === null) {
        await client.invalidateQueries({ queryKey: profileKey(userId) });
      }
      return state;
    },
  });
}
