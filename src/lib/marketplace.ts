import { z } from "zod";

// Shared, client-safe rules for the script marketplace.
export const CATEGORIES = [
  "Jobs",
  "Vehicles",
  "Economy",
  "Admin tools",
  "Interface",
  "Gameplay",
  "Maps",
  "Utilities",
  "Other",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const SCRIPT_BUCKET = "script-files";
export const MAX_FILE_BYTES = 50 * 1024 * 1024;
export const PAGE_SIZE = 24;
export const MAX_PENDING_SCRIPTS = 10;

export type ScriptStatus = "pending" | "approved" | "rejected" | "unpublished";
export type VersionStatus = "pending" | "approved" | "rejected";

export const STATUS_LABEL: Record<ScriptStatus, string> = {
  pending: "In review",
  approved: "Live",
  rejected: "Changes needed",
  unpublished: "Unpublished",
};

export function isCategory(value: string): value is Category {
  return (CATEGORIES as readonly string[]).includes(value);
}

export const listingSchema = z.object({
  title: z.string().trim().min(3, "Give the script a title of at least 3 characters.").max(80, "Keep the title under 80 characters."),
  summary: z
    .string()
    .trim()
    .min(10, "Write a short summary of at least 10 characters.")
    .max(160, "Keep the summary under 160 characters."),
  description: z
    .string()
    .trim()
    .min(20, "Describe the script in at least 20 characters.")
    .max(8000, "Keep the description under 8,000 characters."),
  installGuide: z.string().trim().max(8000, "Keep the install guide under 8,000 characters."),
  category: z.string().refine(isCategory, "Choose a category."),
});
export type ListingInput = z.infer<typeof listingSchema>;

export const versionSchema = z.object({
  version: z
    .string()
    .trim()
    .regex(/^\d{1,4}\.\d{1,4}(\.\d{1,4})?$/, "Use a version number like 1.0.0."),
  changelog: z.string().trim().max(2000, "Keep the changelog under 2,000 characters."),
});

export const displayNameSchema = z
  .string()
  .trim()
  .min(3, "Choose a creator name of at least 3 characters.")
  .max(32, "Keep the creator name under 32 characters.")
  .regex(/^[A-Za-z0-9 _.-]+$/, "Creator names can use letters, numbers, spaces, dots, dashes and underscores.");

export function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Check the form and try again.";
}

export function slugify(title: string): string {
  const slug = title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
  return slug || "script";
}

/** Search text is used inside a database filter, so keep only letters, numbers and spaces. */
export function cleanSearch(value: string): string {
  return value
    .replace(/[^\p{L}\p{N} -]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatDate(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

// Review rules: a script is visible to everyone only after a SIXM admin approved it.

/** A removed or rejected script goes back to review when its creator uploads a new version. */
export function statusAfterNewVersion(status: ScriptStatus): ScriptStatus {
  return status === "rejected" ? "pending" : status;
}

/** Only a script waiting for review changes when one of its versions is reviewed. */
export function statusAfterReview(status: ScriptStatus, approved: boolean): ScriptStatus {
  if (status !== "pending") return status;
  return approved ? "approved" : "rejected";
}

/** A file can be downloaded by other members only when the script and that version are both approved. */
export function isDownloadable(script: ScriptStatus, version: VersionStatus): boolean {
  return script === "approved" && version === "approved";
}

/** A fresh storage path in the same creator folder; moving a file there ends download links already handed out. */
export function relocatedFilePath(path: string, id: string): string {
  const folder = path.split("/")[0] ?? "";
  return `${folder}/${id}.zip`;
}

export function validateScriptFile(file: { name: string; size: number }): string | null {
  if (!file.name.toLowerCase().endsWith(".zip")) return "Upload the script as a .zip file.";
  if (file.size === 0) return "That file is empty.";
  if (file.size > MAX_FILE_BYTES) return "The file is larger than 50 MB.";
  return null;
}

export type ScriptCardData = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  category: string;
  downloads: number;
  publishedAt: string | null;
  creator: string;
  /** Explicit team designation; review alone never grants this. */
  official?: boolean;
};

export type VersionData = {
  id: string;
  version: string;
  changelog: string;
  fileName: string;
  fileSize: number;
  status: VersionStatus;
  reviewNote: string | null;
  createdAt: string;
};

export type ScriptDetail = ScriptCardData & {
  description: string;
  installGuide: string;
  versions: VersionData[];
};

export type OwnScript = ScriptDetail & {
  status: ScriptStatus;
  reviewNote: string | null;
};

export type LibraryItem = {
  scriptId: string;
  slug: string;
  title: string;
  available: boolean;
  downloadedVersion: string;
  latestVersion: string | null;
};

export type Dashboard = {
  creatorName: string | null;
  scripts: OwnScript[];
  library: LibraryItem[];
};

export type ReviewItem = {
  versionId: string;
  version: string;
  changelog: string;
  fileName: string;
  fileSize: number;
  createdAt: string;
  firstSubmission: boolean;
  script: {
    id: string;
    slug: string;
    title: string;
    summary: string;
    description: string;
    installGuide: string;
    category: string;
    creator: string;
  };
};

export type ReportItem = {
  id: string;
  reason: string;
  createdAt: string;
  script: { id: string; slug: string; title: string; live: boolean };
};

export type ReviewQueue = { versions: ReviewItem[]; reports: ReportItem[] };

export type ActionResult<T = unknown> = ({ ok: true } & T) | { ok: false; error: string };
