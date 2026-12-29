import { Link } from "@tanstack/react-router";
import { MailCheck } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { useRef, useState, type FormEvent } from "react";

import { useAuth } from "@/components/account/AuthProvider";
import { EmailField, NameField, Notice, PasswordField, SubmitButton } from "@/components/account/Fields";
import { ResendConfirmation, useCooldown, type Cooldown } from "@/components/account/ResendConfirmation";
import { supabase } from "@/integrations/supabase/client";
import { CONFIRMATION_PATH, EXISTING_ACCOUNT_MESSAGE, MIN_PASSWORD_LENGTH, authErrorMessage, authRedirectBase, signInError } from "@/lib/account";
import { nameProblem } from "@/lib/profile";
import { checkSignupName } from "@/lib/profile.functions";
import { cn } from "@/lib/utils";

export type AuthMode = "signin" | "signup" | "forgot" | "confirm";

function redirectTo(path: string) {
  return `${authRedirectBase(window.location.hostname, window.location.origin)}${path}`;
}

const tabClass =
  "eyebrow flex-1 border-b-2 px-2 pb-3 text-center text-sm transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";
const textLink = "font-medium text-primary underline underline-offset-4 hover:text-foreground";

/** Keeps the page to return to after sign-in while moving between the account forms. */
type Next = "tester" | undefined;
/** The invite code from an invite link; it travels with the forms and is sent once, at registration. */
type Invite = string | undefined;
const keep = (next: Next, invite: Invite) => ({ ...(next ? { next } : {}), ...(invite ? { invite } : {}) });

export function AuthForms({ mode, next, invite }: { mode: AuthMode; next?: Next; invite?: Invite }) {
  const { linkError, resetLinkFailed, clearLinkError } = useAuth();
  const [email, setEmail] = useState("");
  const cooldown = useCooldown();
  const form = { email, setEmail, onSubmit: clearLinkError, next, invite, cooldown };

  if (mode === "confirm") {
    return (
      <div className="grid gap-5">
        {linkError && !resetLinkFailed ? (
          <p role="alert" className="text-secondary-text">{linkError}</p>
        ) : null}
        <ResendConfirmation email={email} setEmail={setEmail} cooldown={cooldown} onRequest={clearLinkError} />
        <p className="text-secondary-text">
          Already confirmed?{" "}
          <Link to="/account" search={keep(next, invite)} onClick={clearLinkError} className={textLink}>
            Sign in
          </Link>
        </p>
        <Link
          to="/account"
          search={{ ...keep(next, invite), mode: "signup" }}
          onClick={clearLinkError}
          className="justify-self-start text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground"
        >
          Create an account
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-6">
      {mode === "forgot" ? null : (
        <nav aria-label="Account" className="flex gap-2">
          <Link
            to="/account"
            search={keep(next, invite)}
            aria-current={mode === "signin" ? "page" : undefined}
            className={cn(
              tabClass,
              mode === "signin"
                ? "border-primary text-foreground"
                : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            Sign in
          </Link>
          <Link
            to="/account"
            search={{ ...keep(next, invite), mode: "signup" }}
            aria-current={mode === "signup" ? "page" : undefined}
            className={cn(
              tabClass,
              mode === "signup"
                ? "border-primary text-foreground"
                : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            Create account
          </Link>
        </nav>
      )}
      {resetLinkFailed && mode === "forgot" ? <Notice tone="error">{linkError}</Notice> : null}
      {mode === "signin" ? (
        <SignInForm key="signin" {...form} />
      ) : mode === "signup" ? (
        <SignUpForm key="signup" {...form} />
      ) : (
        <ForgotForm key="forgot" {...form} />
      )}
    </div>
  );
}

type FormProps = { email: string; setEmail: (value: string) => void; onSubmit: () => void; next: Next; invite: Invite; cooldown: Cooldown };

function SignInForm({ email, setEmail, onSubmit, next, invite, cooldown }: FormProps) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ReturnType<typeof signInError> | null>(null);
  /** The address whose password was right but whose email is not confirmed yet. */
  const [unconfirmed, setUnconfirmed] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    onSubmit();
    setBusy(true);
    setError(null);
    setUnconfirmed(null);
    try {
      const address = email.trim();
      const { error: failure } = await supabase.auth.signInWithPassword({
        email: address,
        password,
      });
      if (failure) {
        if (failure.code === "email_not_confirmed") {
          setPassword("");
          setUnconfirmed(address);
        } else setError(signInError(failure));
      }
    } catch (failure) {
      setError(signInError(failure));
    } finally {
      setBusy(false);
    }
  }

  if (unconfirmed) {
    return (
      <div className="grid gap-4">
        <p className="text-secondary-text">
          Confirm your email first. Open the latest SIXM link sent to{" "}
          <span className="break-all font-medium text-foreground">{unconfirmed}</span>.
        </p>
        <ResendConfirmation email={unconfirmed} cooldown={cooldown} />
        <button type="button" className={cn(textLink, "justify-self-start text-sm")} onClick={() => setUnconfirmed(null)}>
          Back to sign in
        </button>
      </div>
    );
  }

  return (
    <div className="grid gap-5">
      <form onSubmit={submit} onChange={() => setError(null)} className="grid gap-5">
        <fieldset disabled={busy} className="grid min-w-0 gap-5">
          <EmailField id="signin-email" value={email} onChange={setEmail} />
          <PasswordField
            id="signin-password"
            label="Password"
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
          />
        </fieldset>
        {error ? (
          <Notice tone="error">
            {error.message}
            {error.offerSignup ? (
              <>
                {" "}
                <Link to="/account" search={{ ...keep(next, invite), mode: "signup" }} className={textLink}>
                  Create an account
                </Link>
              </>
            ) : null}
          </Notice>
        ) : null}
        <SubmitButton busy={busy}>{busy ? "Signing in" : "Sign in"}</SubmitButton>
      </form>
      <div className="flex flex-wrap justify-between gap-3 text-sm text-muted-foreground">
        <Link
          to="/account"
          search={{ ...keep(next, invite), mode: "forgot" }}
          className="underline underline-offset-4 hover:text-primary"
        >
          Forgot your password?
        </Link>
        <Link
          to="/account"
          search={{ ...keep(next, invite), mode: "confirm" }}
          onClick={onSubmit}
          className="underline underline-offset-4 hover:text-primary"
        >
          Need a confirmation email?
        </Link>
      </div>
    </div>
  );
}

function SignUpForm({ email, setEmail, onSubmit, next, invite, cooldown }: FormProps) {
  const checkName = useServerFn(checkSignupName);
  const [name, setName] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  /** The latest text, so a slow answer about an earlier name is dropped. */
  const typed = useRef("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  function changeName(value: string) {
    typed.current = value;
    setName(value);
    setNameError(null);
  }

  /** True when the name can be used. A failed check does not block: the name is checked again when it is saved. */
  async function nameIsFree(): Promise<boolean> {
    const value = typed.current.trim();
    let problem = nameProblem(value);
    if (!problem) {
      const result = await checkName({ data: { name: value } }).catch(() => null);
      if (result && !result.ok) problem = result.error;
    }
    if (typed.current.trim() === value) setNameError(problem);
    return problem === null;
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    onSubmit();
    setError(null);
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Use at least ${MIN_PASSWORD_LENGTH} characters for your password.`);
      return;
    }
    setBusy(true);
    try {
      if (!(await nameIsFree())) return;
      const address = email.trim();
      const { data, error: failure } = await supabase.auth.signUp({
        email: address,
        password,
        options: { emailRedirectTo: redirectTo(CONFIRMATION_PATH), data: { display_name: typed.current.trim(), ...(invite ? { invite } : {}) } },
      });
      // A confirmed existing address either returns an error or an obfuscated user with no identities.
      const known = failure?.code === "user_already_exists" || failure?.code === "email_exists" || data.user?.identities?.length === 0;
      if (known) setError(EXISTING_ACCOUNT_MESSAGE);
      else if (failure) setError(authErrorMessage(failure));
      // With email confirmation on there is no session yet: the visitor is not signed in.
      else if (!data.session) {
        setSentTo(address);
        cooldown.start();
      }
    } catch (failure) {
      setError(authErrorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  if (sentTo) {
    return (
      <div className="grid gap-4">
        <div role="status" className="grid gap-4">
          <MailCheck className="h-8 w-8 text-primary" aria-hidden="true" />
          <h2 className="display text-3xl">Check your email</h2>
          <p className="text-foreground/80">
            Check the inbox and spam folder for <span className="break-all font-medium text-foreground">{sentTo}</span>.
            Open the newest SIXM link to continue.
          </p>
        </div>
        <ResendConfirmation email={sentTo} cooldown={cooldown} />
        <Link
          to="/account"
          search={keep(next, invite)}
          className="justify-self-start text-sm font-medium text-primary underline underline-offset-4 hover:text-foreground"
        >
          Go to sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-5">
      <NameField id="signup-name" value={name} onChange={changeName} onBlur={() => (name.trim() ? void nameIsFree() : undefined)} error={nameError} />
      <EmailField id="signup-email" value={email} onChange={setEmail} />
      <PasswordField
        id="signup-password"
        label="Password"
        value={password}
        onChange={setPassword}
        autoComplete="new-password"
        minLength={MIN_PASSWORD_LENGTH}
        hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
      />
      {invite ? <Notice tone="success">You were invited by a SIXM member. Finish your signup to add a ticket for both of you.</Notice> : null}
      {error ? <Notice tone="error">{error}</Notice> : null}
      <SubmitButton busy={busy}>{busy ? "Creating account" : "Create account"}</SubmitButton>
      <p className="text-sm text-muted-foreground">
        Next, you’ll confirm your email and connect Discord.
      </p>
    </form>
  );
}

function ForgotForm({ email, setEmail, onSubmit, next, invite }: FormProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    onSubmit();
    setBusy(true);
    setError(null);
    try {
      const address = email.trim();
      const { error: failure } = await supabase.auth.resetPasswordForEmail(address, {
        redirectTo: redirectTo("/reset-password"),
      });
      if (failure) setError(authErrorMessage(failure));
      else setSentTo(address);
    } catch (failure) {
      setError(authErrorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-5">
      <div>
        <h2 className="display text-3xl">Reset your password</h2>
        <p className="mt-2 text-foreground/80">
          Enter your account email and we will send you a link to choose a new password.
        </p>
      </div>
      {sentTo ? (
        <Notice tone="success">
          If an account exists for <span className="break-all font-medium">{sentTo}</span>, a reset
          link is on its way. It can be used once.
        </Notice>
      ) : (
        <form onSubmit={submit} className="grid gap-5">
          <EmailField id="forgot-email" value={email} onChange={setEmail} />
          {error ? <Notice tone="error">{error}</Notice> : null}
          <SubmitButton busy={busy}>{busy ? "Sending" : "Send reset link"}</SubmitButton>
        </form>
      )}
      <Link
        to="/account"
        search={keep(next, invite)}
        className="justify-self-start text-sm text-muted-foreground underline underline-offset-4 transition-colors hover:text-primary"
      >
        Back to sign in
      </Link>
    </div>
  );
}
