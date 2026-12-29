import type { User } from "@supabase/supabase-js";
import { useQuery } from "@tanstack/react-query";

import { recentlyConfirmed } from "@/lib/account";

class WelcomeRetry extends Error {
  constructor(readonly seconds: number) {
    super("Welcome email temporarily unavailable.");
  }
}

// Run outside the auth listener. Mail failures must never block the account or recovery.
export function useWelcomeEmail(user: User | null) {
  const confirmedAt = user?.email_confirmed_at;
  useQuery({
    queryKey: ["account", "welcome", user?.id, confirmedAt],
    enabled: !!user && !user.app_metadata?.["sixm_welcome"] && recentlyConfirmed(confirmedAt),
    staleTime: Infinity,
    retry: 1,
    retryDelay: (_, error) => (error instanceof WelcomeRetry ? error.seconds * 1000 : 30_000),
    queryFn: async () => {
      const { welcomeAfterConfirmation } = await import("@/lib/account-mail.functions");
      const retryAfter = await welcomeAfterConfirmation();
      if (retryAfter) throw new WelcomeRetry(retryAfter);
      return true;
    },
  });
}
