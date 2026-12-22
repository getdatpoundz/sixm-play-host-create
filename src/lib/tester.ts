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
export type TesterState = { access: TesterAccess; fileReady: boolean };

export function testerAccess(input: { admin: boolean; status: string | null }): TesterAccess {
  if (input.admin) return "admin";
  return isTesterStatus(input.status) ? input.status : "none";
}

export function canDownloadBuild(access: TesterAccess): boolean {
  return access === "approved" || access === "admin";
}

/** One request per account: a pending, approved or revoked account cannot ask again. */
export function canRequestAccess(access: TesterAccess): boolean {
  return access === "none";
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
