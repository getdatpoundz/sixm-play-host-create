import { useRouterState } from "@tanstack/react-router";

import { useAuth } from "@/components/account/AuthProvider";

/** Keep the beta signup context for old links while switching between account forms. */
export function useBetaReturn(): { next?: "tester" } {
  const { status } = useAuth();
  const fromTester = useRouterState({
    select: ({ location }) =>
      location.pathname === "/tester" ||
      (location.pathname === "/account" && (location.search as Record<string, unknown>)["next"] === "tester"),
  });
  return status !== "signedIn" && fromTester ? { next: "tester" } : {};
}
