import { supabaseAdmin } from "@/integrations/supabase/client.server";

import { recheckInvitedMembers } from "./discord.server";
import type { ActionResult } from "./marketplace";
import { isAdmin, type Caller } from "./marketplace.server";
import { storedFileProblem } from "./tester-release.server";
import {
  TESTER_BUCKET,
  TESTER_FILE,
  TESTER_FILE_BYTES,
  canDownloadBuild,
  parseInviteProgress,
  parseManifest,
  releaseFileName,
  releasePath,
  testerAccess,
  verifyManifestSignature,
  type InviteProgress,
  type ReleaseInfo,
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

/** The active signed release, asked for as the caller: the database answers only testers and admins. */
async function activeRelease(caller: Caller): Promise<ReleaseInfo | null> {
  const { data, error } = await caller.supabase.rpc("sixm_windows_update");
  if (error) {
    console.error("tester activeRelease", error.message);
    throw new Error("Could not check the tester release");
  }
  const parsed = parseManifest(data);
  if (!parsed.ok) return null;
  const { version, bytes, sha256 } = parsed.manifest;
  return { version, bytes, sha256 };
}

/**
 * The caller's own invite link and count, answered by the database for the session account only.
 * The same call queues the account for admin review once the goal is reached; it never approves.
 */
async function inviteProgress(caller: Caller): Promise<InviteProgress | null> {
  const { data, error } = await caller.supabase.rpc("discord_invite_progress");
  if (error) {
    console.error("tester inviteProgress", error.message);
    throw new Error("Could not load invites");
  }
  return parseInviteProgress(data);
}

export async function getState(caller: Caller): Promise<TesterState> {
  // Older verified invitees are re-checked first (bounded, with cooldowns), so the count below is current.
  await recheckInvitedMembers(caller.userId);
  // Invites next: reaching the goal may have just queued this account, which accessOf then sees.
  const invites = await inviteProgress(caller);
  const access = await accessOf(caller);
  if (!canDownloadBuild(access)) return { access, fileReady: false, release: null, invites };
  const release = await activeRelease(caller);
  // A release is only ever activated after its stored file was verified; 0.20.5 is the fallback.
  return { access, fileReady: release ? true : await buildReady(caller), release, invites };
}

/** A link that works for one minute, issued only after access is checked again for this caller. */
export async function getDownload(caller: Caller): Promise<ActionResult<{ url: string }>> {
  if (!canDownloadBuild(await accessOf(caller))) return fail("This account does not have tester access.");
  const release = await activeRelease(caller);
  if (!release && !(await buildReady(caller))) return fail("The tester build is not available yet. Check back soon.");
  const [path, name] = release ? [releasePath(release.version), releaseFileName(release.version)] : [TESTER_FILE, TESTER_FILE];
  // Signed as the caller, not with the service key: storage checks the grant once more.
  const signed = await caller.supabase.storage.from(TESTER_BUCKET).createSignedUrl(path, 60, { download: name });
  if (signed.error || !signed.data) {
    console.error("tester getDownload", signed.error?.message);
    return fail("The download could not be started. Try again.");
  }
  return { ok: true, url: signed.data.signedUrl };
}

/**
 * Makes an uploaded release the active one. Order matters: admin first, then the signed manifest,
 * then the stored file itself (read as this admin, so storage rules apply), and only then the
 * single database call that activates it. Nothing here logs the manifest, the link or the caller.
 */
export async function publishRelease(caller: Caller, input: unknown): Promise<ActionResult<{ version: string }>> {
  if (!(await isAdmin(caller))) return fail("Only an admin can publish a tester update.");
  const parsed = parseManifest(input);
  if (!parsed.ok) return fail(parsed.error);
  const manifest = parsed.manifest;
  if (!(await verifyManifestSignature(manifest))) return fail("The manifest signature is not valid for the SIXM release key.");

  const signed = await caller.supabase.storage.from(TESTER_BUCKET).createSignedUrl(releasePath(manifest.version), 60);
  if (signed.error || !signed.data) {
    return fail("The ZIP for this version is not in private storage under your account. Upload it first.");
  }
  let problem: string | null;
  try {
    problem = await storedFileProblem(await fetch(signed.data.signedUrl), manifest);
  } catch {
    return fail("The stored ZIP could not be read for verification.");
  }
  if (problem === "missing") return fail("The stored ZIP could not be read for verification.");
  if (problem) {
    return fail(
      problem === "size"
        ? "The stored ZIP does not have the size the manifest states. Nothing was activated."
        : "The stored ZIP does not have the SHA-256 checksum the manifest states. Nothing was activated.",
    );
  }

  const { data, error } = await supabaseAdmin.rpc("tester_release_activate", {
    _version: manifest.version,
    _bytes: manifest.bytes,
    _sha256: manifest.sha256,
    _signature: manifest.signature,
    _admin: caller.userId,
  });
  if (error) {
    console.error("tester publishRelease", error.message);
    return fail("The release could not be activated.");
  }
  if (data === "activated" || data === "already_active") return { ok: true, version: manifest.version };
  if (data === "not_newer") return fail("This version is not newer than the latest published release. Nothing was activated.");
  return fail("The release was refused. Nothing was activated.");
}
