// Pure helpers for the SIXM account flows (no browser or network access here).

export const PRODUCTION_ORIGIN = "https://joinsixm.com";
export const MIN_PASSWORD_LENGTH = 8;

/**
 * Where links in account emails return to. Live hosts always return to joinsixm.com;
 * previews and local development return to themselves so the flow can be tried there.
 */
export function authRedirectBase(hostname: string, origin: string): string {
  const local = hostname === "localhost" || hostname === "127.0.0.1";
  const preview = hostname.includes("preview--") || hostname.endsWith(".lovableproject.com");
  return local || preview ? origin : PRODUCTION_ORIGIN;
}

export type AuthLanding = {
  recovery: boolean;
  accessToken: string | null;
  refreshToken: string | null;
  error: string | null;
};

/** Reads what an email link put in the address: recovery tokens after "#", or an error. */
export function readAuthLanding(hash: string, search = ""): AuthLanding {
  const fragment = new URLSearchParams(hash.replace(/^#/, ""));
  const query = new URLSearchParams(search.replace(/^\?/, ""));
  const accessToken = fragment.get("access_token");
  const refreshToken = fragment.get("refresh_token");
  const hasTokens = Boolean(accessToken && refreshToken);
  const error =
    fragment.get("error_code") ??
    fragment.get("error") ??
    query.get("error_code") ??
    query.get("error");
  return {
    recovery: hasTokens && fragment.get("type") === "recovery",
    accessToken: hasTokens ? accessToken : null,
    refreshToken: hasTokens ? refreshToken : null,
    error,
  };
}

export const LINK_ERROR_MESSAGE =
  "That email link is no longer valid. Links can be used once and expire after a while — request a new one.";

/** Turns an auth error into a sentence for the visitor, without echoing server internals. */
export function authErrorMessage(error: unknown): string {
  const info = (typeof error === "object" && error !== null ? error : {}) as {
    code?: unknown;
    status?: unknown;
    name?: unknown;
  };
  const code = typeof info.code === "string" ? info.code : "";
  if (code === "invalid_credentials") return "Incorrect email or password.";
  if (code === "email_not_confirmed")
    return "Confirm your email first. Open the link we sent when you created your account.";
  if (code === "user_already_exists" || code === "email_exists")
    return "An account with this email already exists. Sign in instead.";
  if (code === "weak_password")
    return `Choose a stronger password with at least ${MIN_PASSWORD_LENGTH} characters.`;
  if (code === "same_password") return "Choose a password you are not already using.";
  if (code === "email_address_invalid" || code === "validation_failed")
    return "Enter a valid email address.";
  if (code === "signup_disabled") return "New accounts are not open right now.";
  if (code === "user_banned") return "This account cannot sign in.";
  if (code === "session_not_found" || code === "session_expired" || info.name === "AuthSessionMissingError")
    return "Your reset link has expired. Request a new one.";
  if (code.startsWith("over_") || info.status === 429)
    return "Too many attempts. Wait a few minutes and try again.";
  if (info.name === "AuthRetryableFetchError" || info.status === 0)
    return "Could not reach SIXM. Check your connection and try again.";
  return "Something went wrong. Please try again.";
}
