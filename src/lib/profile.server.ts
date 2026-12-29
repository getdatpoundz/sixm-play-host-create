import { supabaseAdmin } from "@/integrations/supabase/client.server";

import type { ActionResult } from "./marketplace";
import type { Caller } from "./marketplace.server";
import { AVATAR_BUCKET, AVATAR_MAX_BYTES, NAME_MAX, avatarPathProblem, nameProblem } from "./profile";

const fail = (error: string) => ({ ok: false as const, error });
const NAME_TAKEN = "That name is already taken. Choose another one.";
const SAVE_FAILED = "Could not save your profile. Please try again.";

/** Removes every stored picture of an account except the one to keep. Best effort. */
export async function removeAvatarFiles(userId: string, keep: string | null = null): Promise<void> {
  const { data, error } = await supabaseAdmin.storage.from(AVATAR_BUCKET).list(userId, { limit: 100 });
  if (error) {
    console.error("profile removeAvatarFiles", error.message);
    return;
  }
  const stale = (data ?? []).map((item) => `${userId}/${item.name}`).filter((path) => path !== keep);
  if (!stale.length) return;
  const removed = await supabaseAdmin.storage.from(AVATAR_BUCKET).remove(stale);
  if (removed.error) console.error("profile removeAvatarFiles", removed.error.message);
}

/** Saves the name for the verified session account only; uniqueness is enforced by the database. */
export async function saveName(caller: Caller, input: string): Promise<ActionResult<{ displayName: string }>> {
  const displayName = input.trim();
  const problem = nameProblem(displayName);
  if (problem) return fail(problem);
  const { error } = await supabaseAdmin
    .from("profiles")
    .upsert(
      { user_id: caller.userId, display_name: displayName, updated_at: new Date().toISOString() },
      { onConflict: "user_id" },
    );
  if (error) {
    if (error.code === "23505") return fail(NAME_TAKEN);
    console.error("profile saveName", error.message);
    return fail(SAVE_FAILED);
  }
  return { ok: true, displayName };
}

/** Whether a new account could take this name. Answers yes or no only, never whose it is. */
export async function checkName(input: string): Promise<ActionResult> {
  const name = input.trim();
  const problem = nameProblem(name);
  if (problem) return fail(problem);
  // "_" is a wildcard in this comparison; the other allowed characters are literal.
  const { data, error } = await supabaseAdmin.from("profiles").select("user_id").ilike("display_name", name.replaceAll("_", "\\_")).limit(1);
  if (error) {
    console.error("profile checkName", error.message);
    return fail("The name could not be checked. Please try again.");
  }
  return data.length ? fail(NAME_TAKEN) : { ok: true };
}

/** Saves the name the account typed at signup, under the same rules as any other name. */
export async function claimSignupName(caller: Caller): Promise<{ saved: boolean; issue: { name: string; error: string } | null }> {
  const { data, error } = await supabaseAdmin.auth.admin.getUserById(caller.userId);
  const metadata: Record<string, unknown> = data.user?.user_metadata ?? {};
  const name = metadata["display_name"];
  if (error || typeof name !== "string" || !name.trim()) return { saved: false, issue: null };
  const result = await saveName(caller, name);
  return result.ok ? { saved: true, issue: null } : { saved: false, issue: { name: name.trim().slice(0, NAME_MAX), error: result.error } };
}

/** Points the profile at a picture the caller uploaded to their own folder, then drops older ones. */
export async function setAvatar(caller: Caller, path: string): Promise<ActionResult<{ avatarPath: string }>> {
  const problem = avatarPathProblem(caller.userId, path);
  if (problem) return fail(problem);
  const fileName = path.slice(caller.userId.length + 1);
  // Looked up as the caller, so the storage rules decide what exists for this account.
  const listed = await caller.supabase.storage.from(AVATAR_BUCKET).list(caller.userId, { limit: 100, search: fileName });
  if (listed.error) {
    console.error("profile setAvatar", listed.error.message);
    return fail(SAVE_FAILED);
  }
  const file = (listed.data ?? []).find((item) => item.name === fileName);
  const metadata: Record<string, unknown> | null = file?.metadata ?? null;
  const size = Number(metadata?.["size"]);
  if (!file || !(size > 0 && size <= AVATAR_MAX_BYTES)) return fail("The picture was not uploaded. Please try again.");

  const { error } = await supabaseAdmin
    .from("profiles")
    .upsert(
      { user_id: caller.userId, avatar_path: path, updated_at: new Date().toISOString() },
      { onConflict: "user_id" },
    );
  if (error) {
    console.error("profile setAvatar", error.message);
    return fail(SAVE_FAILED);
  }
  await removeAvatarFiles(caller.userId, path);
  return { ok: true, avatarPath: path };
}

export async function removeAvatar(caller: Caller): Promise<ActionResult> {
  const { error } = await supabaseAdmin
    .from("profiles")
    .update({ avatar_path: null, updated_at: new Date().toISOString() })
    .eq("user_id", caller.userId);
  if (error) {
    console.error("profile removeAvatar", error.message);
    return fail(SAVE_FAILED);
  }
  await removeAvatarFiles(caller.userId);
  return { ok: true };
}
