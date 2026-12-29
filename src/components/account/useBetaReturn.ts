import { useRouterState } from "@tanstack/react-router";

import { useAuth } from "@/components/account/AuthProvider";

/** Search values that bring a signed-out visitor who came from /tester back there after signing in. */
export function useBetaReturn(): { next?: "tester" } {
  const { status } = useAuth();
  const fromTester = useRouterState({
    select: ({ location }) =>
      location.pathname === "/tester" ||
      (location.pathname === "/account" && (location.search as Record<string, unknown>)["next"] === "tester"),
  });
  return status !== "signedIn" && fromTester ? { next: "tester" } : {};
}
