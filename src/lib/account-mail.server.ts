import { getEmailUnsubscribe, setEmailUnsubscribe } from "@lovable.dev/email-js";

import { supabaseAdmin } from "@/integrations/supabase/client.server";

import { PRODUCTION_ORIGIN } from "./account";
import { digest } from "./discord-crypto.server";

export const mailDomain = new URL(PRODUCTION_ORIGIN).hostname;

export function mailOptions() {
  const apiKey = process.env["LOVABLE_API_KEY"];
  if (!apiKey) throw new Error("Account email is unavailable.");
  return { apiKey, sendUrl: process.env["LOVABLE_SEND_URL"] };
}

// The session or the internal confirmation event supplies only the account ID.
// Never trust recipient, confirmation or consent fields from a client or stale JWT.
export async function confirmedAccount(userId: string) {
  const { data, error } = await supabaseAdmin.auth.admin.getUserById(userId);
  if (error?.status === 404) return null;
  if (error) throw new Error("Could not load the account.");
  const user = data.user;
  if (!user?.email || !user.email_confirmed_at || user.id !== userId) return null;
  return {
    id: user.id,
    email: user.email,
    confirmedAt: user.email_confirmed_at,
    metadata: user.app_metadata,
  };
}

// GoTrue merges app_metadata keys. Never write a stale copy of roles or other preferences.
export async function saveMailState(userId: string, patch: Record<string, unknown>) {
  const { error } = await supabaseAdmin.auth.admin.updateUserById(userId, { app_metadata: patch });
  if (error) throw new Error("Could not save account email settings.");
}

export async function newsPreference(userId: string, requested?: boolean) {
  const account = await confirmedAccount(userId);
  if (!account) throw new Error("Confirm your account before managing emails.");

  // Consent is specific to this address. A domain without a suppression is NOT consent.
  const address = await digest(account.id + ":" + account.email.trim().toLowerCase());
  const consent = account.metadata["sixm_news"];
  const target = { recipient: account.email, domain: mailDomain };
  if (requested === undefined) {
    if (consent?.address !== address || !consent.optedInAt) return false;
    return (await getEmailUnsubscribe(target, mailOptions())).subscribed;
  }

  // Revoke consent before contacting the provider. Grant it only after an explicit,
  // successful opt-in. If either service fails, a future newsletter must fail closed.
  if (!requested) await saveMailState(userId, { sixm_news: null });
  const result = await setEmailUnsubscribe({ ...target, subscribed: requested }, mailOptions());
  if (result.subscribed !== requested) throw new Error("Could not change email preferences.");
  if (requested) {
    await saveMailState(userId, { sixm_news: { address, optedInAt: new Date().toISOString() } });
  }
  return requested;
}
