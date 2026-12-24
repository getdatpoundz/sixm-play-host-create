// Shared rules for the SIXM account profile (name and picture shown in the launcher).

export const NAME_MIN = 3;
export const NAME_MAX = 20;
export const AVATAR_BUCKET = "avatars";
/** Pictures are stored as a square of this many pixels. */
export const AVATAR_SIZE = 256;
export const AVATAR_MAX_BYTES = 512 * 1024;
/** Largest picture a member may pick before it is resized in the browser. */
export const AVATAR_SOURCE_MAX_BYTES = 10 * 1024 * 1024;
export const AVATAR_SOURCE_TYPES = ["image/png", "image/jpeg", "image/webp"];

export const NAME_HINT = `${NAME_MIN}–${NAME_MAX} characters: letters, numbers, _ and -.`;

/** Names that could pass for SIXM itself or its staff. Compared in lower case. */
const RESERVED = new Set([
  "sixm",
  "admin",
  "administrator",
  "moderator",
  "mod",
  "support",
  "staff",
  "system",
  "official",
  "rockstar",
]);

export type Profile = { displayName: string | null; avatarPath: string | null };

/** Why a display name cannot be used, or null when it can. */
export function nameProblem(name: string): string | null {
  if (name.length < NAME_MIN) return `Use at least ${NAME_MIN} characters.`;
  if (name.length > NAME_MAX) return `Use at most ${NAME_MAX} characters.`;
  if (!/^[A-Za-z0-9_-]+$/.test(name)) return "Use only letters, numbers, _ and -.";
  if (RESERVED.has(name.toLowerCase())) return "That name is reserved. Choose another one.";
  return null;
}

/** A picture path is valid only inside the account's own folder, with a generated file name. */
export function avatarPathProblem(userId: string, path: string): string | null {
  const prefix = `${userId}/`;
  if (!userId || !path.startsWith(prefix)) return "That picture does not belong to this account.";
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(webp|png|jpg)$/.test(path.slice(prefix.length)))
    return "That picture file is not valid.";
  return null;
}

/** File extension for a resized picture, or null for a type the storage does not accept. */
export function avatarExtension(type: string): "webp" | "png" | "jpg" | null {
  if (type === "image/webp") return "webp";
  if (type === "image/png") return "png";
  if (type === "image/jpeg") return "jpg";
  return null;
}

/** Why a picked file cannot be used as a picture, or null when it can. */
export function avatarSourceProblem(file: { type: string; size: number }): string | null {
  if (!AVATAR_SOURCE_TYPES.includes(file.type)) return "Choose a PNG, JPG or WebP picture.";
  if (file.size > AVATAR_SOURCE_MAX_BYTES) return "That picture is too large. Choose one under 10 MB.";
  return null;
}
