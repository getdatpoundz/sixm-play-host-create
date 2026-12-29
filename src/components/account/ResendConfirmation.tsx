import { Loader2 } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";

import { EmailField, Notice } from "@/components/account/Fields";
import { outlineButton, primaryButton } from "@/components/marketplace/styles";
import { supabase } from "@/integrations/supabase/client";
import { CONFIRMATION_PATH, RESEND_COOLDOWN_SECONDS, RESEND_MESSAGE, authRedirectBase, resendResult } from "@/lib/account";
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
  cooldown,
  onRequest,
}: {
  email: string;
  setEmail?: (value: string) => void;
  cooldown: Cooldown;
  onRequest?: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ReturnType<typeof resendResult> | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || cooldown.seconds > 0) return;
    setBusy(true);
    setResult(null);
    onRequest?.();
    let failure: unknown;
    try {
      const base = authRedirectBase(window.location.hostname, window.location.origin);
      ({ error: failure } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
        options: { emailRedirectTo: `${base}${CONFIRMATION_PATH}` },
      }));
    } catch (thrown) {
      failure = thrown ?? new Error("Resend failed");
    }
    const result = resendResult(failure);
    setResult(result);
    if (result.neutral || result.wait) cooldown.start();
    setBusy(false);
  }

  return (
    <form onSubmit={submit} aria-label="Resend confirmation email" aria-busy={busy} className="grid gap-4">
      {setEmail ? (
        <fieldset disabled={busy} className="min-w-0">
          <EmailField
            id="resend-email"
            label="Email to confirm"
            value={email}
            onChange={(value) => {
              setResult(null);
              setEmail(value);
            }}
          />
        </fieldset>
      ) : null}
      {result?.neutral ? (
        <p role="status" className="text-sm text-secondary-text">{RESEND_MESSAGE}</p>
      ) : result ? (
        <Notice tone="error">{result.message}</Notice>
      ) : null}
      <button
        type="submit"
        disabled={busy || cooldown.seconds > 0}
        className={cn(setEmail ? primaryButton : outlineButton, "min-h-12 w-full text-base")}
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
        {busy ? "Requesting link" : cooldown.seconds > 0 ? `Resend in ${cooldown.seconds}s` : "Resend email"}
      </button>
    </form>
  );
}
