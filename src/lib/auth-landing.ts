// Captures what an email link put in the address the moment the page loads, before the
// auth client reads and removes it. Tokens stay in memory only; nothing is logged.
import { readAuthLanding, type AuthLanding } from "@/lib/account";

const RECOVERY_KEY = "sixm.password-recovery";

const empty: AuthLanding = { recovery: false, accessToken: null, refreshToken: null, error: null };

export const landing: AuthLanding =
  typeof window === "undefined"
    ? empty
    : readAuthLanding(window.location.hash, window.location.search);

/** True when the opened link was a password reset, also when it had expired: those return to /reset-password. */
export const resetLanding =
  landing.recovery || (typeof window !== "undefined" && window.location.pathname === "/reset-password");

if (landing.recovery) markRecovery();

export function markRecovery() {
  try {
    sessionStorage.setItem(RECOVERY_KEY, "1");
  } catch {
    // Storage blocked: the in-memory state in AuthProvider still covers this page view.
  }
}

export function clearRecovery() {
  try {
    sessionStorage.removeItem(RECOVERY_KEY);
  } catch {
    // Nothing to clear.
  }
}

export function isRecoveryPending(): boolean {
  if (landing.recovery) return true;
  try {
    return sessionStorage.getItem(RECOVERY_KEY) === "1";
  } catch {
    return false;
  }
}

/** Forget the captured tokens once they have been used. */
export function consumeLandingTokens() {
  const tokens =
    landing.accessToken && landing.refreshToken
      ? { access_token: landing.accessToken, refresh_token: landing.refreshToken }
      : null;
  landing.accessToken = null;
  landing.refreshToken = null;
  return tokens;
}
