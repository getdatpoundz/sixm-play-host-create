import { supabaseAdmin } from "@/integrations/supabase/client.server";

import type { ActionResult } from "./marketplace";
import { isAdmin, type Caller } from "./marketplace.server";
import {
  TESTER_BUCKET,
  TESTER_FILE,
  TESTER_FILE_BYTES,
  canDownloadBuild,
  canRequestAccess,
  testerAccess,
  type TesterAccess,
  type TesterState,
} from "./tester";

const fail = (error: string) => ({ ok: false as const, error });

/** Access of the signed-in caller, read as that user so the database rules apply. */
async function accessOf(caller: Caller): Promise<TesterAccess> {
  const [admin, row] = await Promise.all([
    isAdmin(caller),
    caller.supabase.from("tester_access").select("status").eq("user_id", caller.userId).maybeSingle(),
  ]);
  if (row.error) {
    console.error("tester accessOf", row.error.message);
    throw new Error("Could not load tester access");
  }
  return testerAccess({ admin, status: row.data?.status ?? null });
}

/** True when the exact build is in storage. Read as the caller: storage rules decide what is visible. */
async function buildReady(caller: Caller): Promise<boolean> {
  const { data, error } = await caller.supabase.storage.from(TESTER_BUCKET).list("", { limit: 100, search: TESTER_FILE });
  if (error) {
    console.error("tester buildReady", error.message);
    throw new Error("Could not check the tester build");
  }
  return (data ?? []).some((item) => {
    const metadata: Record<string, unknown> | null = item.metadata;
    return item.name === TESTER_FILE && Number(metadata?.["size"]) === TESTER_FILE_BYTES;
  });
}

export async function getState(caller: Caller): Promise<TesterState> {
  const access = await accessOf(caller);
  return { access, fileReady: canDownloadBuild(access) ? await buildReady(caller) : false };
}

export async function requestAccess(caller: Caller): Promise<ActionResult> {
  const access = await accessOf(caller);
  if (!canRequestAccess(access)) {
    return fail(access === "admin" ? "You already have access as an admin." : "You have already requested tester access.");
  }
  // The row is written for the verified caller only, always as a pending request.
  const { error } = await supabaseAdmin
    .from("tester_access")
    .insert({ user_id: caller.userId, status: "pending", requested_at: new Date().toISOString() });
  if (error) {
    if (error.code === "23505") return fail("You have already requested tester access.");
    console.error("tester requestAccess", error.message);
    return fail("The request could not be sent. Try again.");
  }
  return { ok: true };
}

/** A link that works for one minute, issued only after access is checked again for this caller. */
export async function getDownload(caller: Caller): Promise<ActionResult<{ url: string }>> {
  if (!canDownloadBuild(await accessOf(caller))) return fail("This account does not have tester access.");
  if (!(await buildReady(caller))) return fail("The tester build is not available yet. Check back soon.");
  // Signed as the caller, not with the service key: storage checks the grant once more.
  const signed = await caller.supabase.storage.from(TESTER_BUCKET).createSignedUrl(TESTER_FILE, 60, { download: TESTER_FILE });
  if (signed.error || !signed.data) {
    console.error("tester getDownload", signed.error?.message);
    return fail("The download could not be started. Try again.");
  }
  return { ok: true, url: signed.data.signedUrl };
}
