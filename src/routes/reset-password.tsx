import { Link, createFileRoute } from "@tanstack/react-router";
import { CircleCheck } from "lucide-react";
import { useState, type FormEvent } from "react";

import { AccountShell } from "@/components/account/AccountShell";
import { useAuth } from "@/components/account/AuthProvider";
import { LoadingPanel, Notice, PasswordField, SubmitButton } from "@/components/account/Fields";
import { supabase } from "@/integrations/supabase/client";
import { MIN_PASSWORD_LENGTH, authErrorMessage } from "@/lib/account";

const title = "Choose a new password — SIXM";
const description = "Choose a new password for your SIXM account using the link from your email.";

export const Route = createFileRoute("/reset-password")({
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ResetPasswordPage,
});

const linkClass =
  "justify-self-start text-sm font-medium text-primary underline underline-offset-4 hover:text-foreground";

function ResetPasswordPage() {
  const { status, user, recovery, linkError } = useAuth();
  const [done, setDone] = useState(false);

  return (
    <AccountShell
      eyebrow="SIXM account"
      title="Choose a new password"
      intro="Your new password works on joinsixm.com and in the SIXM launcher."
    >
      {done ? (
        <div role="status" className="grid gap-4">
          <CircleCheck className="h-8 w-8 text-primary" aria-hidden="true" />
          <h2 className="display text-3xl">Password updated</h2>
          <p className="text-foreground/80">
            You are signed in here. Use the new password the next time you sign in.
          </p>
          <Link to="/account" className={linkClass}>
            Go to your account
          </Link>
        </div>
      ) : status === "loading" ? (
        <LoadingPanel label="Checking your reset link" />
      ) : user && recovery ? (
        <NewPasswordForm onDone={() => setDone(true)} />
      ) : (
        <div className="grid gap-4">
          <h2 className="display text-3xl">Open the link from your email</h2>
          <Notice tone="error">
            {linkError ??
              "This page only works from a password reset link. Request one and open it on this device."}
          </Notice>
          <Link to="/account" search={{ mode: "forgot" }} className={linkClass}>
            Request a new reset link
          </Link>
        </div>
      )}
    </AccountShell>
  );
}

function NewPasswordForm({ onDone }: { onDone: () => void }) {
  const { finishRecovery, user } = useAuth();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(`Use at least ${MIN_PASSWORD_LENGTH} characters for your password.`);
      return;
    }
    if (password !== confirm) {
      setError("The two passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const { error: failure } = await supabase.auth.updateUser({ password });
      if (failure) {
        setError(authErrorMessage(failure));
      } else {
        onDone();
        finishRecovery();
      }
    } catch (failure) {
      setError(authErrorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-5">
      <p className="text-sm text-muted-foreground">
        New password for <span className="break-all font-medium text-foreground">{user?.email}</span>
      </p>
      <PasswordField
        id="new-password"
        label="New password"
        value={password}
        onChange={setPassword}
        autoComplete="new-password"
        minLength={MIN_PASSWORD_LENGTH}
        hint={`At least ${MIN_PASSWORD_LENGTH} characters.`}
      />
      <PasswordField
        id="confirm-password"
        label="Confirm new password"
        value={confirm}
        onChange={setConfirm}
        autoComplete="new-password"
      />
      {error ? <Notice tone="error">{error}</Notice> : null}
      <SubmitButton busy={busy}>{busy ? "Saving" : "Save new password"}</SubmitButton>
    </form>
  );
}
