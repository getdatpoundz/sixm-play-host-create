import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Database } from "@/integrations/supabase/types";

import {
  MAX_FILE_BYTES,
  MAX_PENDING_SCRIPTS,
  PAGE_SIZE,
  SCRIPT_BUCKET,
  cleanSearch,
  displayNameSchema,
  firstIssue,
  isCategory,
  isDownloadable,
  listingSchema,
  relocatedFilePath,
  slugify,
  statusAfterNewVersion,
  statusAfterReview,
  versionSchema,
  type ActionResult,
  type Dashboard,
  type LibraryItem,
  type OwnScript,
  type ReviewQueue,
  type ScriptCardData,
  type ScriptDetail,
  type ScriptStatus,
  type VersionData,
  type VersionStatus,
} from "./marketplace";

type Db = SupabaseClient<Database>;
/** The signed-in caller: `supabase` reads as that user, so database access rules apply. */
export type Caller = { supabase: Db; userId: string };

const fail = (error: string) => ({ ok: false as const, error });

function publicClient(): Db {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Marketplace backend is not configured");
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

type VersionRow = {
  id: string;
  version: string;
  changelog: string;
  file_name: string;
  file_size: number;
  status: string;
  review_note: string | null;
  created_at: string;
};

const VERSION_COLUMNS = "id, version, changelog, file_name, file_size, status, review_note, created_at";

function toVersions(rows: VersionRow[] | null | undefined): VersionData[] {
  return (rows ?? [])
    .map((row) => ({
      id: row.id,
      version: row.version,
      changelog: row.changelog,
      fileName: row.file_name,
      fileSize: row.file_size,
      status: row.status as VersionStatus,
      reviewNote: row.review_note,
      createdAt: row.created_at,
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

// ---------- Public reads ----------

export async function listScripts(input: { q: string; category: string; page: number; official?: boolean | undefined }): Promise<{
  items: ScriptCardData[];
  total: number;
  page: number;
}> {
  const page = Math.max(1, Math.min(500, Math.floor(input.page) || 1));
  let query = publicClient()
    .from("scripts")
    .select("id, slug, title, summary, category, download_count, published_at, is_official, creators(display_name)", {
      count: "exact",
    })
    .eq("status", "approved")
    .eq("is_official", input.official ?? false);
  if (isCategory(input.category)) query = query.eq("category", input.category);
  const q = cleanSearch(input.q);
  if (q) query = query.or(`title.ilike.%${q}%,summary.ilike.%${q}%`);
  const from = (page - 1) * PAGE_SIZE;
  const { data, count, error } = await query
    .order("published_at", { ascending: false })
    .order("id")
    .range(from, from + PAGE_SIZE - 1);
  if (error) {
    // Asking for a page past the end is not a failure.
    if (page > 1) return { items: [], total: 0, page };
    console.error("listScripts", error.message);
    throw new Error("Could not load scripts");
  }
  return {
    page,
    total: count ?? 0,
    items: (data ?? []).map((row) => ({
      id: row.id,
      slug: row.slug,
      title: row.title,
      summary: row.summary,
      category: row.category,
      downloads: row.download_count,
      publishedAt: row.published_at,
      creator: row.creators?.display_name ?? "Unknown creator",
      official: row.is_official,
    })),
  };
}

export async function getScript(slug: string): Promise<ScriptDetail | null> {
  const { data, error } = await publicClient()
    .from("scripts")
    .select(
      `id, slug, title, summary, description, install_guide, category, download_count, published_at, is_official, creators(display_name), script_versions(${VERSION_COLUMNS})`,
    )
    .eq("slug", slug)
    .eq("status", "approved")
    .maybeSingle();
  if (error) {
    console.error("getScript", error.message);
    throw new Error("Could not load the script");
  }
  if (!data) return null;
  return {
    id: data.id,
    slug: data.slug,
    title: data.title,
    summary: data.summary,
    description: data.description,
    installGuide: data.install_guide,
    category: data.category,
    downloads: data.download_count,
    publishedAt: data.published_at,
    creator: data.creators?.display_name ?? "Unknown creator",
    official: data.is_official,
    versions: toVersions(data.script_versions).filter((version) => version.status === "approved"),
  };
}

// ---------- Signed-in reads ----------

const OWN_COLUMNS = `id, slug, title, summary, description, install_guide, category, status, review_note, download_count, published_at, creators(display_name), script_versions(${VERSION_COLUMNS})`;

type OwnRow = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  description: string;
  install_guide: string;
  category: string;
  status: string;
  review_note: string | null;
  download_count: number;
  published_at: string | null;
  creators: { display_name: string } | null;
  script_versions: VersionRow[];
};

function toOwn(row: OwnRow): OwnScript {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    description: row.description,
    installGuide: row.install_guide,
    category: row.category,
    status: row.status as ScriptStatus,
    reviewNote: row.review_note,
    downloads: row.download_count,
    publishedAt: row.published_at,
    creator: row.creators?.display_name ?? "",
    versions: toVersions(row.script_versions),
  };
}

export async function getDashboard(caller: Caller): Promise<Dashboard> {
  const [creator, scripts, library] = await Promise.all([
    caller.supabase.from("creators").select("display_name").eq("user_id", caller.userId).maybeSingle(),
    caller.supabase
      .from("scripts")
      .select(OWN_COLUMNS)
      .eq("creator_id", caller.userId)
      .order("created_at", { ascending: false })
      .limit(200),
    caller.supabase
      .from("script_downloads")
      .select("version, updated_at, scripts(id, slug, title, status, script_versions(version, status, created_at))")
      .eq("user_id", caller.userId)
      .order("updated_at", { ascending: false })
      .limit(200),
  ]);
  if (creator.error || scripts.error || library.error) {
    console.error("getDashboard", creator.error?.message, scripts.error?.message, library.error?.message);
    throw new Error("Could not load your scripts");
  }
  const items: LibraryItem[] = [];
  for (const row of library.data ?? []) {
    const script = row.scripts;
    if (!script) continue;
    const latest = [...script.script_versions]
      .filter((version) => version.status === "approved")
      .sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
    items.push({
      scriptId: script.id,
      slug: script.slug,
      title: script.title,
      available: script.status === "approved" && Boolean(latest),
      downloadedVersion: row.version,
      latestVersion: latest?.version ?? null,
    });
  }
  return {
    creatorName: creator.data?.display_name ?? null,
    scripts: (scripts.data ?? []).map(toOwn),
    library: items,
  };
}

export async function getOwnScript(caller: Caller, id: string): Promise<OwnScript | null> {
  const { data, error } = await caller.supabase
    .from("scripts")
    .select(OWN_COLUMNS)
    .eq("id", id)
    .eq("creator_id", caller.userId)
    .maybeSingle();
  if (error) {
    console.error("getOwnScript", error.message);
    throw new Error("Could not load the script");
  }
  return data ? toOwn(data) : null;
}

// ---------- Uploads ----------

/** Confirms the uploaded object belongs to the caller and really is a ZIP archive. */
async function verifyUpload(userId: string, path: string): Promise<{ size: number } | { error: string }> {
  if (!path.startsWith(`${userId}/`) || !/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.zip$/.test(path)) {
    return { error: "That upload could not be found. Choose the file again." };
  }
  const signed = await supabaseAdmin.storage.from(SCRIPT_BUCKET).createSignedUrl(path, 60);
  if (signed.error || !signed.data) return { error: "That upload could not be found. Choose the file again." };
  const response = await fetch(signed.data.signedUrl, { headers: { Range: "bytes=0-3" } });
  if (!response.ok || !response.body) return { error: "That upload could not be found. Choose the file again." };
  const total = Number(response.headers.get("content-range")?.split("/")[1] ?? response.headers.get("content-length"));
  const reader = response.body.getReader();
  const first = await reader.read();
  await reader.cancel().catch(() => undefined);
  const bytes = first.value;
  const isZip = bytes && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
  if (!isZip || !Number.isFinite(total) || total <= 0 || total > MAX_FILE_BYTES) {
    await supabaseAdmin.storage.from(SCRIPT_BUCKET).remove([path]);
    return { error: "The file is not a valid .zip archive of up to 50 MB." };
  }
  return { size: total };
}

function cleanFileName(name: string): string {
  const base = name.replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^-+/, "").slice(-80);
  return base.toLowerCase().endsWith(".zip") ? base : `${base || "script"}.zip`;
}

// ---------- Creator writes ----------

export type NewVersionInput = { version: string; changelog: string; filePath: string; fileName: string };
export type NewScriptInput = NewVersionInput & {
  displayName: string;
  title: string;
  summary: string;
  description: string;
  installGuide: string;
  category: string;
};

export async function createScript(caller: Caller, input: NewScriptInput): Promise<ActionResult<{ id: string }>> {
  const listing = listingSchema.safeParse(input);
  if (!listing.success) return fail(firstIssue(listing.error));
  const version = versionSchema.safeParse(input);
  if (!version.success) return fail(firstIssue(version.error));

  const existing = await supabaseAdmin.from("creators").select("user_id").eq("user_id", caller.userId).maybeSingle();
  if (existing.error) return fail("Something went wrong. Try again.");
  if (!existing.data) {
    const name = displayNameSchema.safeParse(input.displayName);
    if (!name.success) return fail(firstIssue(name.error));
    const created = await supabaseAdmin.from("creators").insert({ user_id: caller.userId, display_name: name.data });
    if (created.error) {
      return fail(created.error.code === "23505" ? "That creator name is already taken." : "Something went wrong. Try again.");
    }
  }

  const waiting = await supabaseAdmin
    .from("scripts")
    .select("id", { count: "exact", head: true })
    .eq("creator_id", caller.userId)
    .eq("status", "pending");
  if ((waiting.count ?? 0) >= MAX_PENDING_SCRIPTS) {
    return fail("You already have several scripts waiting for review. Wait for those to be reviewed first.");
  }

  const upload = await verifyUpload(caller.userId, input.filePath);
  if ("error" in upload) return fail(upload.error);

  const slug = `${slugify(listing.data.title)}-${crypto.randomUUID().slice(0, 6)}`;
  const script = await supabaseAdmin
    .from("scripts")
    .insert({
      creator_id: caller.userId,
      slug,
      title: listing.data.title,
      summary: listing.data.summary,
      description: listing.data.description,
      install_guide: listing.data.installGuide,
      category: listing.data.category,
      status: "pending",
    })
    .select("id")
    .single();
  if (script.error) {
    console.error("createScript", script.error.message);
    return fail("The script could not be saved. Try again.");
  }
  const added = await supabaseAdmin.from("script_versions").insert({
    script_id: script.data.id,
    version: version.data.version,
    changelog: version.data.changelog,
    file_path: input.filePath,
    file_name: cleanFileName(input.fileName),
    file_size: upload.size,
    status: "pending",
  });
  if (added.error) {
    console.error("createScript version", added.error.message);
    await supabaseAdmin.from("scripts").delete().eq("id", script.data.id);
    return fail("The script could not be saved. Try again.");
  }
  return { ok: true, id: script.data.id };
}

export async function updateScript(
  caller: Caller,
  input: { id: string; title: string; summary: string; description: string; installGuide: string; category: string },
): Promise<ActionResult> {
  const listing = listingSchema.safeParse(input);
  if (!listing.success) return fail(firstIssue(listing.error));
  const { data, error } = await supabaseAdmin
    .from("scripts")
    .update({
      title: listing.data.title,
      summary: listing.data.summary,
      description: listing.data.description,
      install_guide: listing.data.installGuide,
      category: listing.data.category,
      updated_at: new Date().toISOString(),
    })
    .eq("id", input.id)
    .eq("creator_id", caller.userId)
    .select("id");
  if (error) return fail("The changes could not be saved. Try again.");
  if (!data.length) return fail("That script could not be found.");
  return { ok: true };
}

export async function addVersion(caller: Caller, input: NewVersionInput & { scriptId: string }): Promise<ActionResult> {
  const version = versionSchema.safeParse(input);
  if (!version.success) return fail(firstIssue(version.error));
  const script = await supabaseAdmin
    .from("scripts")
    .select("id, status, script_versions(status)")
    .eq("id", input.scriptId)
    .eq("creator_id", caller.userId)
    .maybeSingle();
  if (script.error) return fail("Something went wrong. Try again.");
  if (!script.data) return fail("That script could not be found.");
  if (script.data.script_versions.some((row) => row.status === "pending")) {
    return fail("A version of this script is already waiting for review.");
  }
  const upload = await verifyUpload(caller.userId, input.filePath);
  if ("error" in upload) return fail(upload.error);
  const added = await supabaseAdmin.from("script_versions").insert({
    script_id: script.data.id,
    version: version.data.version,
    changelog: version.data.changelog,
    file_path: input.filePath,
    file_name: cleanFileName(input.fileName),
    file_size: upload.size,
    status: "pending",
  });
  if (added.error) {
    return fail(
      added.error.code === "23505" ? "This script already has that version number. Use a higher one." : "The version could not be saved. Try again.",
    );
  }
  const next = statusAfterNewVersion(script.data.status as ScriptStatus);
  if (next !== script.data.status) {
    await supabaseAdmin
      .from("scripts")
      .update({ status: next, review_note: null, updated_at: new Date().toISOString() })
      .eq("id", script.data.id);
  }
  return { ok: true };
}

/**
 * Moves every stored file of a script to a new path, so download links issued before the script
 * was hidden stop working at once instead of when they expire.
 */
async function withdrawIssuedLinks(scriptId: string): Promise<boolean> {
  const versions = await supabaseAdmin.from("script_versions").select("id, file_path").eq("script_id", scriptId);
  if (versions.error) return false;
  let ok = true;
  for (const version of versions.data) {
    const next = relocatedFilePath(version.file_path, crypto.randomUUID());
    const bucket = supabaseAdmin.storage.from(SCRIPT_BUCKET);
    const moved = await bucket.move(version.file_path, next);
    if (moved.error) {
      console.error("withdrawIssuedLinks move", moved.error.message);
      ok = false;
      continue;
    }
    const saved = await supabaseAdmin.from("script_versions").update({ file_path: next }).eq("id", version.id);
    if (saved.error) {
      console.error("withdrawIssuedLinks save", saved.error.message);
      await bucket.move(next, version.file_path);
      ok = false;
    }
  }
  return ok;
}

export async function setPublished(caller: Caller, input: { id: string; published: boolean }): Promise<ActionResult> {
  const script = await supabaseAdmin
    .from("scripts")
    .select("id, status, script_versions(status)")
    .eq("id", input.id)
    .eq("creator_id", caller.userId)
    .maybeSingle();
  if (script.error) return fail("Something went wrong. Try again.");
  if (!script.data) return fail("That script could not be found.");
  const status = script.data.status as ScriptStatus;
  let next: ScriptStatus;
  if (!input.published) {
    if (status !== "approved" && status !== "pending") return fail("This script is not published.");
    next = "unpublished";
  } else {
    if (status !== "unpublished") return fail("This script cannot be republished from here.");
    // Going live again without a new review is allowed only for a script that was approved before.
    next = script.data.script_versions.some((row) => row.status === "approved") ? "approved" : "pending";
  }
  const { error } = await supabaseAdmin
    .from("scripts")
    .update({ status: next, updated_at: new Date().toISOString() })
    .eq("id", script.data.id);
  if (error) return fail("The change could not be saved. Try again.");
  if (!input.published && !(await withdrawIssuedLinks(script.data.id))) {
    return fail("The script is hidden, but download links already handed out may work for up to a minute.");
  }
  return { ok: true };
}

// ---------- Downloads and reports ----------

export async function isAdmin(caller: Caller): Promise<boolean> {
  const { data, error } = await caller.supabase.rpc("has_role", { _user_id: caller.userId, _role: "admin" });
  return !error && data === true;
}

export async function getDownload(
  caller: Caller,
  input: { scriptId: string; versionId?: string | undefined },
): Promise<ActionResult<{ url: string }>> {
  const script = await supabaseAdmin
    .from("scripts")
    .select("id, status, creator_id, script_versions(id, version, status, file_path, file_name, created_at)")
    .eq("id", input.scriptId)
    .maybeSingle();
  if (script.error) return fail("Something went wrong. Try again.");
  if (!script.data) return fail("That script could not be found.");
  const status = script.data.status as ScriptStatus;
  const versions = [...script.data.script_versions].sort((a, b) => b.created_at.localeCompare(a.created_at));

  let target: (typeof versions)[number] | undefined;
  let record = false;
  if (input.versionId) {
    // A specific version, including ones not yet approved: creator and admins only.
    const allowed = script.data.creator_id === caller.userId || (await isAdmin(caller));
    if (!allowed) return fail("That file is not available.");
    target = versions.find((version) => version.id === input.versionId);
  } else {
    target = versions.find((version) => isDownloadable(status, version.status as VersionStatus));
    record = true;
  }
  if (!target) return fail("This script is not available for download.");

  const signed = await supabaseAdmin.storage
    .from(SCRIPT_BUCKET)
    .createSignedUrl(target.file_path, 60, { download: target.file_name });
  if (signed.error || !signed.data) return fail("The download could not be started. Try again.");
  if (record) {
    const { error } = await supabaseAdmin.rpc("record_script_download", {
      _user_id: caller.userId,
      _script_id: script.data.id,
      _version: target.version,
    });
    if (error) console.error("record_script_download", error.message);
  }
  return { ok: true, url: signed.data.signedUrl };
}

export async function reportScript(caller: Caller, input: { scriptId: string; reason: string }): Promise<ActionResult> {
  const reason = input.reason.trim();
  if (reason.length < 10) return fail("Describe the problem in at least 10 characters.");
  if (reason.length > 1000) return fail("Keep the report under 1,000 characters.");
  const script = await supabaseAdmin.from("scripts").select("id").eq("id", input.scriptId).eq("status", "approved").maybeSingle();
  if (!script.data) return fail("That script could not be found.");
  const { error } = await supabaseAdmin
    .from("script_reports")
    .insert({ script_id: script.data.id, reporter_id: caller.userId, reason });
  if (error) {
    return fail(error.code === "23505" ? "You have already reported this script. Our team will review it." : "The report could not be sent. Try again.");
  }
  return { ok: true };
}

// ---------- Admin review ----------

export async function getReviewQueue(caller: Caller): Promise<ReviewQueue | null> {
  if (!(await isAdmin(caller))) return null;
  const [versions, reports] = await Promise.all([
    caller.supabase
      .from("script_versions")
      .select(
        "id, version, changelog, file_name, file_size, created_at, scripts!inner(id, slug, title, summary, description, install_guide, category, status, creators(display_name))",
      )
      .eq("status", "pending")
      .in("scripts.status", ["pending", "approved"])
      .order("created_at")
      .limit(100),
    caller.supabase
      .from("script_reports")
      .select("id, reason, created_at, scripts(id, slug, title, status)")
      .eq("status", "open")
      .order("created_at")
      .limit(100),
  ]);
  if (versions.error || reports.error) {
    console.error("getReviewQueue", versions.error?.message, reports.error?.message);
    throw new Error("Could not load the review queue");
  }
  return {
    versions: (versions.data ?? []).map((row) => ({
      versionId: row.id,
      version: row.version,
      changelog: row.changelog,
      fileName: row.file_name,
      fileSize: row.file_size,
      createdAt: row.created_at,
      firstSubmission: row.scripts.status === "pending",
      script: {
        id: row.scripts.id,
        slug: row.scripts.slug,
        title: row.scripts.title,
        summary: row.scripts.summary,
        description: row.scripts.description,
        installGuide: row.scripts.install_guide,
        category: row.scripts.category,
        creator: row.scripts.creators?.display_name ?? "Unknown creator",
      },
    })),
    reports: (reports.data ?? []).flatMap((row) =>
      row.scripts
        ? [
            {
              id: row.id,
              reason: row.reason,
              createdAt: row.created_at,
              script: {
                id: row.scripts.id,
                slug: row.scripts.slug,
                title: row.scripts.title,
                live: row.scripts.status === "approved",
              },
            },
          ]
        : [],
    ),
  };
}

const NOT_ADMIN = "Only SIXM admins can do that.";

export async function reviewVersion(
  caller: Caller,
  input: { versionId: string; approve: boolean; note: string },
): Promise<ActionResult> {
  if (!(await isAdmin(caller))) return fail(NOT_ADMIN);
  const note = input.note.trim().slice(0, 1000);
  if (!input.approve && note.length < 5) return fail("Tell the creator what needs to change.");
  const version = await supabaseAdmin
    .from("script_versions")
    .select("id, status, script_id, scripts!inner(status, published_at)")
    .eq("id", input.versionId)
    .maybeSingle();
  if (version.error) return fail("Something went wrong. Try again.");
  if (!version.data || version.data.status !== "pending") return fail("That version is no longer waiting for review.");
  const now = new Date().toISOString();
  const updated = await supabaseAdmin
    .from("script_versions")
    .update({ status: input.approve ? "approved" : "rejected", review_note: input.approve ? null : note, reviewed_at: now })
    .eq("id", version.data.id)
    .eq("status", "pending");
  if (updated.error) return fail("The review could not be saved. Try again.");
  const current = version.data.scripts.status as ScriptStatus;
  const next = statusAfterReview(current, input.approve);
  if (next !== current) {
    const changed = await supabaseAdmin
      .from("scripts")
      .update({
        status: next,
        review_note: input.approve ? null : note,
        updated_at: now,
        ...(next === "approved" && !version.data.scripts.published_at ? { published_at: now } : {}),
      })
      .eq("id", version.data.script_id);
    if (changed.error) return fail("The review could not be saved. Try again.");
  }
  return { ok: true };
}

export async function removeScript(caller: Caller, input: { scriptId: string; note: string }): Promise<ActionResult> {
  if (!(await isAdmin(caller))) return fail(NOT_ADMIN);
  const note = input.note.trim().slice(0, 1000);
  if (note.length < 5) return fail("Tell the creator why the script is removed.");
  const now = new Date().toISOString();
  const { data, error } = await supabaseAdmin
    .from("scripts")
    .update({ status: "rejected", review_note: note, updated_at: now })
    .eq("id", input.scriptId)
    .select("id");
  if (error) return fail("The script could not be removed. Try again.");
  if (!data.length) return fail("That script could not be found.");
  // A removed script keeps no approved file: it can only return through a new, reviewed version.
  const withdrawn = await supabaseAdmin
    .from("script_versions")
    .update({ status: "rejected", review_note: note, reviewed_at: now })
    .eq("script_id", input.scriptId)
    .in("status", ["approved", "pending"]);
  if (withdrawn.error) return fail("The script was hidden, but its files could not be withdrawn. Try again.");
  if (!(await withdrawIssuedLinks(input.scriptId))) {
    return fail("The script was removed, but download links already handed out may work for up to a minute.");
  }
  await supabaseAdmin
    .from("script_reports")
    .update({ status: "resolved", resolved_at: now })
    .eq("script_id", input.scriptId)
    .eq("status", "open");
  return { ok: true };
}

export async function resolveReport(caller: Caller, input: { reportId: string }): Promise<ActionResult> {
  if (!(await isAdmin(caller))) return fail(NOT_ADMIN);
  const { error } = await supabaseAdmin
    .from("script_reports")
    .update({ status: "resolved", resolved_at: new Date().toISOString() })
    .eq("id", input.reportId);
  return error ? fail("The report could not be updated. Try again.") : { ok: true };
}

/** Explicit designation for the admin's own genuine team packages; it never approves a release. */
export async function setOfficial(caller: Caller, input: { scriptId: string; official: boolean }): Promise<ActionResult> {
  if (!(await isAdmin(caller))) return fail(NOT_ADMIN);
  const { data, error } = await supabaseAdmin.rpc("script_official_set", { _actor: caller.userId, _script: input.scriptId, _official: input.official });
  if (error) return fail("The designation could not be saved. Try again.");
  return data === true ? { ok: true } : fail("Only your own SIXM team uploads can be designated here.");
}

export async function getOfficialCandidates(caller: Caller) {
  if (!(await isAdmin(caller))) return null;
  const { data, error } = await caller.supabase.from("scripts").select("id, title, status, is_official").eq("creator_id", caller.userId).order("created_at", { ascending: false }).order("id").limit(100);
  if (error) throw new Error("Could not load team uploads");
  return (data ?? []).map(row => ({ id: row.id, title: row.title, status: row.status, official: row.is_official }));
}
