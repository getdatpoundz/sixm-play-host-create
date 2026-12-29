// Pure helpers for the SIXM account flows (no browser or network access here).

export const PRODUCTION_ORIGIN = "https://joinsixm.com";
export const MIN_PASSWORD_LENGTH = 8;
export const EXISTING_ACCOUNT_MESSAGE = "An account with this email already exists. Sign in instead.";

/** Limit the browser fallback to new confirmations, never ordinary later logins. */
export function recentlyConfirmed(confirmedAt: string | undefined) {
  if (!confirmedAt) return false;
  const age = Date.now() - Date.parse(confirmedAt);
  return age >= -60_000 && age < 15 * 60_000;
}

/**
 * Where links in account emails return to. Live hosts always return to joinsixm.com;
 * previews and local development return to themselves so the flow can be tried there.
 */
const PROJECT_PREVIEW_HOST =
  /^id-preview(?:-[0-9]+)?--317d45da-dd15-4503-8dd5-c21a77aeb4cf\.lovable\.app$/;

export function authRedirectBase(hostname: string, origin: string): string {
  const local = hostname === "localhost" || hostname === "127.0.0.1";
  const preview = PROJECT_PREVIEW_HOST.test(hostname) || hostname.endsWith(".lovableproject.com");
  return local || preview ? origin : PRODUCTION_ORIGIN;
}

/** Beta links, including previously sent emails, finish signup on the account page. */
export const CONFIRMATION_PATH = "/account?next=tester";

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
  "This link has expired or was already used.";

/** A neutral response is not proof of delivery or even of an account. */
export const RESEND_MESSAGE =
  "Only unconfirmed accounts get a new link. Check your inbox and spam folder.";
/** Minimum wait between attempts in this tab. The service may enforce longer limits. */
export const RESEND_COOLDOWN_SECONDS = 60;

/** Keep account-specific responses indistinguishable without claiming an email was sent. */
export function resendResult(error: unknown): { neutral: true } | { neutral: false; message: string; wait: boolean } {
  if (!error) return { neutral: true };
  const info = error as { code?: unknown; status?: unknown; name?: unknown };
  const code = typeof info.code === "string" ? info.code : "";
  if (["user_not_found", "user_already_exists", "email_exists", "user_banned"].includes(code)) return { neutral: true };
  if (code.startsWith("over_") || info.status === 429)
    return { neutral: false, message: "Too many requests. Wait a few minutes before trying again.", wait: true };
  if (code === "email_address_invalid" || code === "validation_failed" || info.name === "AuthRetryableFetchError" || info.status === 0)
    return { neutral: false, message: authErrorMessage(error), wait: false };
  return { neutral: false, message: "The email could not be sent. Please try again.", wait: false };
}

/** Only an explicit sign-in response can tell us that the account is missing. */
export function signInError(error: unknown) {
  const code = error && typeof error === "object" && "code" in error ? error.code : undefined;
  if (code === "user_not_found") {
    return { message: "No account found with this email address.", offerSignup: true };
  }
  if (code === "invalid_credentials") {
    return { message: "This email may not be registered, or the password may be wrong.", offerSignup: true };
  }
  return { message: authErrorMessage(error), offerSignup: false };
}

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
  if (code === "user_already_exists" || code === "email_exists") return EXISTING_ACCOUNT_MESSAGE;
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
