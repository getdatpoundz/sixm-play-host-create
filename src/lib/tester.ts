// Shared tester-access rules and the one private tester build. Safe for the browser: no secrets.

export const TESTER_BUCKET = "sixm-testers";
/** The only object in the bucket anyone can reach, stored at the bucket root. */
export const TESTER_FILE = "SIXM_0.20.5_Windows_x64.zip";
export const TESTER_FILE_BYTES = 36_644_739;
export const TESTER_FILE_SHA256 = "db3c9dafcc8e57e5bc7f03cd2e7cb24727bb56b372e8e76b0c12833c4cc42d79";
export const TESTER_BUILD_NAME = "SIXM Alpha 0.20.5";
export const TESTER_BUILD_META = "Alpha 0.20.5 · Windows x64 · 34.95 MiB";

export const TESTER_STATUSES = ["pending", "approved", "revoked"] as const;
export type TesterStatus = (typeof TESTER_STATUSES)[number];
export function isTesterStatus(value: unknown): value is TesterStatus {
  return typeof value === "string" && (TESTER_STATUSES as readonly string[]).includes(value);
}

/** What the signed-in account may do. "none" is every regular signup: no access and no request yet. */
export type TesterAccess = "none" | TesterStatus | "admin";
/** release is the active signed release; null means the 0.20.5 fallback applies. */
export type TesterState = {
  access: TesterAccess;
  fileReady: boolean;
  release: ReleaseInfo | null;
  tickets: TicketProgress | null;
  /** The name chosen at signup when it could not be saved, with the reason. */
  nameIssue?: { name: string; error: string } | null;
  /** The one-time welcome steps still ahead; null for earlier accounts and once finished. */
  onboarding?: OnboardingState | null;
};

export type OnboardingStep = 1 | 2 | 3;
export type OnboardingState = { step: OnboardingStep; skipped: boolean };

// ---- Beta tickets ---------------------------------------------------------------------------------
// Counted by the database, with the same calculation as the draw: 1 for the account, at most 1 for a verified
// Discord membership while that bonus is on, and 1 per qualified referral, without a cap.
// Tickets only weight the draw; access is always an admin's decision.

export type TicketProgress = {
  code: string;
  tickets: number;
  bonus: 0 | 1;
  /** While off, nothing on the site may promise the bonus. */
  bonusEnabled: boolean;
  qualified: number;
  awaitingDiscord: number;
  awaitingEmail: number;
  needsName: boolean;
  /** A Discord account is connected. */
  linked: boolean;
  /** That account is a verified member of the SIXM server. */
  member: boolean;
  /** In the pool for the next draw. */
  entered: boolean;
  /** Picked in a draw. */
  selected: boolean;
};

export const REFERRAL_MILESTONES = [1, 3, 5, 10, 25, 50] as const;

/** The next goal, how many qualified referrals are left and how far along; next is null past the last one. */
export function milestoneProgress(qualified: number): { next: number | null; left: number; percent: number } {
  const next = REFERRAL_MILESTONES.find((goal) => goal > qualified) ?? null;
  if (next === null) return { next, left: 0, percent: 100 };
  return { next, left: next - qualified, percent: Math.round((qualified / next) * 100) };
}

const INVITE_CODE = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/;
/** The invite code from a link, in its stored form, or null when it is not one. */
export function cleanInviteCode(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const code = value.trim().toUpperCase();
  return INVITE_CODE.test(code) ? code : null;
}

const COUNT = (value: unknown): value is number => typeof value === "number" && Number.isInteger(value) && value >= 0;

/** Null unless the answer is complete and adds up, so a wrong total is never shown. */
export function parseTicketProgress(value: unknown): TicketProgress | null {
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;
  const code = cleanInviteCode(record["code"]);
  const { base, bonus, tickets, qualified, awaiting_discord: awaitingDiscord, awaiting_email: awaitingEmail } = record;
  if (!code || !COUNT(tickets) || !COUNT(qualified) || !COUNT(awaitingDiscord) || !COUNT(awaitingEmail)) return null;
  const { bonus_enabled: bonusEnabled, needs_name: needsName, linked, member } = record;
  if (typeof bonusEnabled !== "boolean" || typeof needsName !== "boolean" || typeof linked !== "boolean" || typeof member !== "boolean") return null;
  if (base !== 1 || (bonus !== 0 && bonus !== 1) || (bonus === 1 && !(bonusEnabled && member)) || tickets !== base + bonus + qualified) return null;
  return { code, tickets, bonus, bonusEnabled, qualified, awaitingDiscord, awaitingEmail, needsName, linked, member,
    entered: record["entered"] === true, selected: record["selected"] === true };
}

export function parseOnboarding(value: unknown): OnboardingState | null {
  if (typeof value !== "object" || value === null) return null;
  const { step, skipped } = value as Record<string, unknown>;
  return step === 1 || step === 2 || step === 3 ? { step, skipped: skipped === true } : null;
}

/** The profile milestone. Signed in means the account exists and its email is confirmed. */
export function profileMilestone({ linked, member }: { linked: boolean; member: boolean }) {
  const steps = [
    { id: "account", label: "Create SIXM account", done: true },
    { id: "email", label: "Verify email", done: true },
    { id: "discord", label: "Connect Discord", done: linked || member },
    { id: "server", label: "Join SIXM Discord", done: member },
  ] as const;
  return { steps, percent: steps.filter((step) => step.done).length * 25, next: steps.find((step) => !step.done)?.id ?? null };
}

/** Always the public site address, so a link copied in a preview still works for the invited person. */
export function inviteLink(code: string): string {
  return `https://joinsixm.com/account?mode=signup&invite=${code}`;
}

export function testerAccess(input: { admin: boolean; status: string | null }): TesterAccess {
  if (input.admin) return "admin";
  return isTesterStatus(input.status) ? input.status : "none";
}

export function canDownloadBuild(access: TesterAccess): boolean {
  return access === "approved" || access === "admin";
}

/** Why a chosen file is not the tester build, checked before any byte is uploaded. */
export function buildFileProblem(file: { name: string; size: number }): string | null {
  if (file.name !== TESTER_FILE) return `The file must be named exactly ${TESTER_FILE}.`;
  if (file.size !== TESTER_FILE_BYTES) {
    return `The file must be exactly ${TESTER_FILE_BYTES.toLocaleString("en-GB")} bytes. This one is ${file.size.toLocaleString("en-GB")} bytes.`;
  }
  return null;
}

export function hashProblem(sha256Hex: string): string | null {
  return sha256Hex.toLowerCase() === TESTER_FILE_SHA256
    ? null
    : "The file's SHA-256 checksum does not match the 0.20.5 build. Nothing was uploaded.";
}

export function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

// ---- Signed releases (0.20.12 and later) ----------------------------------------------------------
// Nothing about a specific release lives in code: the active release is whatever an admin published
// with a manifest signed by the SIXM release key. Only the public half of that key is here.

export const RELEASE_MAX_BYTES = 41_943_040;
const RELEASE_MIN = [0, 20, 12] as const;
export const RELEASE_PUBLIC_JWK = {
  kty: "RSA",
  n: "662GfImgHbrDK-yMqXZtCPYg9PnYF4l11S6fMKRstb713F2mzVVUcNfY5cN44Cbo4QN89dJy4oW4P7KoJwM9o12b0zg00lE3xSjBF2DzSWBcPVhY2Obow9FkNWx64clC2xSyjFJYPhrG7u1UlsfgUcYPZJcn-nI-xT5IAcOPd_zmEZApC1273qzYDHDE1hkQMAyY7d6h6bKiNpK2yO4pj2LtQsQEP2XMIEdwXmdQi546gyR-ybGn28IoLBqTwQJnRFuSmqywCPciojqtBFjGEs87kFfV4SUau8BWvrImuMkNV6y5eF5LjlFx-A2XePkbamJ7CEo5Tg6BHZXpVlXa7GB5w3oG4Xd1BGd9-yHCD_Zk50mrS93j9LcXIVEGRp2kVp8EcDsQzB8ElzP7cbR1aZPK-LH8lp0SDitjrXISAEMy7Awcl20o3UZnb43dfG_cmgWj4iZx3YvoboV6bTUDWtlK5FC0WG671R-1v5ktnj-eG3y4YDTjlphG1uGj4JgV",
  e: "AQAB",
} as const;

export type ReleaseManifest = { version: string; bytes: number; sha256: string; signature: string };
/** What the pages show about the active release. */
export type ReleaseInfo = Pick<ReleaseManifest, "version" | "bytes" | "sha256">;

const PART = "(0|[1-9][0-9]{0,3})";
const VERSION = new RegExp(`^${PART}\\.${PART}\\.${PART}$`);

/** The three numbers of a canonical version from 0.20.12 on, otherwise null. */
export function releaseVersionParts(version: string): [number, number, number] | null {
  const match = VERSION.exec(version);
  if (!match) return null;
  const parts: [number, number, number] = [Number(match[1]), Number(match[2]), Number(match[3])];
  for (let i = 0; i < 3; i += 1) {
    const diff = parts[i]! - RELEASE_MIN[i]!;
    if (diff !== 0) return diff > 0 ? parts : null;
  }
  return parts;
}

export function releaseFileName(version: string): string {
  return `SIXM_${version}_Windows_x64.zip`;
}

/** Object key inside the private tester bucket. */
export function releasePath(version: string): string {
  return `windows-x64/${releaseFileName(version)}`;
}

export function formatMiB(bytes: number): string {
  return `${(bytes / 1_048_576).toFixed(2)} MiB`;
}

const MANIFEST_KEYS = ["bytes", "sha256", "signature", "version"];

/** Accepts only an object with exactly version, bytes, sha256 and signature in their strict forms. */
export function parseManifest(value: unknown): { ok: true; manifest: ReleaseManifest } | { ok: false; error: string } {
  const bad = (error: string) => ({ ok: false as const, error });
  if (typeof value !== "object" || value === null || Array.isArray(value)) return bad("The manifest must be a JSON object.");
  const record = value as Record<string, unknown>;
  if (Object.keys(record).sort().join() !== MANIFEST_KEYS.join()) {
    return bad("The manifest must have exactly these fields: version, bytes, sha256, signature.");
  }
  const { version, bytes, sha256, signature } = record;
  if (typeof version !== "string" || !releaseVersionParts(version)) {
    return bad("The manifest version must look like 0.20.12 (three numbers, no leading zeros) and be 0.20.12 or later.");
  }
  if (typeof bytes !== "number" || !Number.isInteger(bytes) || bytes < 1 || bytes > RELEASE_MAX_BYTES) {
    return bad(`The manifest size must be a whole number of bytes from 1 to ${RELEASE_MAX_BYTES.toLocaleString("en-GB")}.`);
  }
  if (typeof sha256 !== "string" || !/^[0-9a-f]{64}$/.test(sha256)) {
    return bad("The manifest SHA-256 must be 64 lowercase hex characters.");
  }
  if (typeof signature !== "string" || !/^[A-Za-z0-9+/]{512}$/.test(signature)) {
    return bad("The manifest signature must be 512 characters of standard base64.");
  }
  return { ok: true, manifest: { version, bytes, sha256, signature } };
}

/** The exact text the release key signs. */
export function manifestMessage(manifest: Pick<ReleaseManifest, "version" | "bytes" | "sha256">): string {
  return `SIXM-WINDOWS-X64-V1\n${manifest.version}\n${manifest.bytes}\n${manifest.sha256}\n`;
}

/** RSASSA-PKCS1-v1_5 with SHA-256. Runs unchanged in the browser and on the server. */
export async function verifyManifestSignature(
  manifest: ReleaseManifest,
  jwk: { kty: string; n: string; e: string } = RELEASE_PUBLIC_JWK,
): Promise<boolean> {
  try {
    const algorithm = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };
    const key = await crypto.subtle.importKey("jwk", { kty: jwk.kty, n: jwk.n, e: jwk.e, alg: "RS256", ext: true }, algorithm, false, ["verify"]);
    const signature = Uint8Array.from(atob(manifest.signature), (char) => char.charCodeAt(0));
    return await crypto.subtle.verify(algorithm, key, signature, new TextEncoder().encode(manifestMessage(manifest)));
  } catch {
    return false;
  }
}

/** Why a chosen ZIP is not the file the manifest describes, checked before any byte is uploaded. */
export function releaseFileProblem(file: { name: string; size: number }, manifest: ReleaseManifest): string | null {
  const name = releaseFileName(manifest.version);
  if (file.name !== name) return `The ZIP must be named exactly ${name} to match the manifest.`;
  if (file.size !== manifest.bytes) {
    return `The manifest says ${manifest.bytes.toLocaleString("en-GB")} bytes, but this ZIP is ${file.size.toLocaleString("en-GB")} bytes.`;
  }
  return null;
}
