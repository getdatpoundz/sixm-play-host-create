// Must stay first: it reads the email-link address before the auth client clears it.
import {
  clearRecovery,
  consumeLandingTokens,
  isRecoveryPending,
  landing,
  markRecovery,
  resetLanding,
} from "@/lib/auth-landing";

import type { User } from "@supabase/supabase-js";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { useWelcomeEmail } from "@/components/account/useWelcomeEmail";
import { supabase } from "@/integrations/supabase/client";
import { LINK_ERROR_MESSAGE } from "@/lib/account";
import { cleanInviteCode } from "@/lib/tester";

type AuthValue = {
  /** "loading" until the saved session has been restored in the browser. */
  status: "loading" | "signedOut" | "signedIn";
  user: User | null;
  isAdmin: boolean;
  checkingRole: boolean;
  /** True while a password-reset link is being completed. */
  recovery: boolean;
  /** Message for an expired or already used email link. */
  linkError: string | null;
  /** True when that link was a password reset rather than an account confirmation. */
  resetLinkFailed: boolean;
  clearLinkError: () => void;
  finishRecovery: () => void;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthValue | null>(null);

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [recovery, setRecovery] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setRecovery(isRecoveryPending());
    if (landing.error) setLinkError(LINK_ERROR_MESSAGE);

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "PASSWORD_RECOVERY") {
        markRecovery();
        setRecovery(true);
      }
      if (event === "SIGNED_OUT") {
        clearRecovery();
        setRecovery(false);
      }
      if (event === "INITIAL_SESSION") {
        // Links issued for the launcher carry the session after "#". If the client did not
        // pick it up itself, hand it over once; the server still validates the tokens.
        const tokens = consumeLandingTokens();
        if (tokens && session?.access_token !== tokens.access_token) {
          setTimeout(() => {
            void supabase.auth.setSession(tokens).then(({ error }) => {
              if (!active) return;
              if (error) {
                clearRecovery();
                setRecovery(false);
                setLinkError(LINK_ERROR_MESSAGE);
                setUser(session?.user ?? null);
              }
              setReady(true);
            });
          }, 0);
          return;
        }
      }
      if (session?.user && !resetLanding) setLinkError(null);
      setUser(session?.user ?? null);
      setReady(true);
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  // A recovery link may land on any page: always continue on the reset page.
  useEffect(() => {
    if (!ready) return;
    const path = window.location.pathname;
    if (recovery && landing.recovery && path !== "/reset-password") {
      landing.recovery = false;
      void router.navigate({ to: "/reset-password", replace: true });
    } else if (linkError && !user && !resetLanding && path !== "/reset-password") {
      // Route the failed link once. Subsequent visits to sign in or register must open those forms.
      const params = new URLSearchParams(window.location.search);
      if (path === "/account" && params.get("mode") === "forgot") return;
      const tester = path === "/tester" || (path === "/account" && params.get("next") === "tester");
      const invite = path === "/account" ? cleanInviteCode(params.get("invite")) : null;
      landing.error = null;
      void router.navigate({
        to: "/account",
        search: { mode: "confirm", ...(tester ? { next: "tester" as const } : {}), ...(invite ? { invite } : {}) },
        replace: true,
      });
    }
  }, [ready, recovery, linkError, user, router]);

  const clearLinkError = useCallback(() => setLinkError(null), []);

  const finishRecovery = useCallback(() => {
    clearRecovery();
    landing.recovery = false;
    setRecovery(false);
  }, []);

  const signOut = useCallback(async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    // "local" ends this browser's session only, so the launcher stays signed in.
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) throw error;
  }, [queryClient]);

  useWelcomeEmail(ready && !recovery && !resetLanding && !linkError ? user : null);

  // One role check for all menus and pages. Privileged actions still verify the caller on the server.
  const userId = user?.id;
  const role = useQuery({
    queryKey: ["account", "admin", userId],
    enabled: ready && !!userId && !recovery,
    queryFn: async () => {
      if (!userId) return false;
      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userId)
        .eq("role", "admin");
      return !error && !!data?.length;
    },
  });
  const isAdmin = ready && !!userId && !recovery && role.isSuccess && role.data === true;
  const checkingRole = !ready || (!!userId && !recovery && role.isPending);

  const value = useMemo<AuthValue>(
    () => ({
      status: !ready ? "loading" : user ? "signedIn" : "signedOut",
      user,
      isAdmin,
      checkingRole,
      recovery,
      linkError,
      resetLinkFailed: Boolean(linkError) && resetLanding,
      clearLinkError,
      finishRecovery,
      signOut,
    }),
    [
      ready,
      user,
      isAdmin,
      checkingRole,
      recovery,
      linkError,
      clearLinkError,
      finishRecovery,
      signOut,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
