import { Loader2 } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";

import { EmailField, Notice } from "@/components/account/Fields";
import { outlineButton } from "@/components/marketplace/styles";
import { supabase } from "@/integrations/supabase/client";
import { RESEND_COOLDOWN_SECONDS, RESEND_SENT_MESSAGE, authRedirectBase, confirmationPath, resendResult } from "@/lib/account";
import { cn } from "@/lib/utils";

export type Cooldown = { seconds: number; start: () => void };

/** Counts down to the next allowed email; shared by the account forms so changing tab does not reset it. */
export function useCooldown(): Cooldown {
  const [until, setUntil] = useState(0);
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!until) return;
    const timer = setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= until) clearInterval(timer);
    }, 1000);
    return () => clearInterval(timer);
  }, [until]);
  const start = useCallback(() => {
    setNow(Date.now());
    setUntil(Date.now() + RESEND_COOLDOWN_SECONDS * 1000);
  }, []);
  return { seconds: Math.max(0, Math.ceil((until - now) / 1000)), start };
}

/** Sends the signup confirmation again, only when asked. With setEmail the visitor can type the address. */
export function ResendConfirmation({
  email,
  setEmail,
  next,
  cooldown,
  onSent,
}: {
  email: string;
  setEmail?: (value: string) => void;
  next: "tester" | undefined;
  cooldown: Cooldown;
  onSent?: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || cooldown.seconds > 0) return;
    setBusy(true);
    setError(null);
    setSent(false);
    let failure: unknown;
    try {
      const base = authRedirectBase(window.location.hostname, window.location.origin);
      ({ error: failure } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
        options: { emailRedirectTo: `${base}${confirmationPath(next)}` },
      }));
    } catch (thrown) {
      failure = thrown ?? new Error("Resend failed");
    }
    const result = resendResult(failure);
    if (result.sent) {
      setSent(true);
      onSent?.();
    } else setError(result.message);
    if (result.sent || result.wait) cooldown.start();
    setBusy(false);
  }

  return (
    <form onSubmit={submit} aria-label="Resend confirmation email" aria-busy={busy} className="grid gap-4">
      {setEmail ? <EmailField id="resend-email" label="Email to confirm" value={email} onChange={setEmail} /> : null}
      {error ? <Notice tone="error">{error}</Notice> : null}
      {sent ? <Notice tone="success">{RESEND_SENT_MESSAGE}</Notice> : null}
      <button type="submit" disabled={busy || cooldown.seconds > 0} className={cn(outlineButton, "w-full")}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
        {busy ? "Sending" : "Resend confirmation email"}
      </button>
      {cooldown.seconds > 0 ? (
        <p className="text-sm text-muted-foreground">You can request another email in {cooldown.seconds} s.</p>
      ) : null}
    </form>
  );
}
