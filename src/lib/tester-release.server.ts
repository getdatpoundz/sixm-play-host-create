import { createHash } from "node:crypto";

/**
 * Reads a stored file as a stream and says why it is not the file a manifest describes.
 * Never holds the whole file in memory and stops reading as soon as it is too long.
 */
export async function storedFileProblem(response: Response, expected: { bytes: number; sha256: string }): Promise<string | null> {
  if (!response.ok || !response.body) return "missing";
  const hash = createHash("sha256");
  const reader = response.body.getReader();
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > expected.bytes) {
      await reader.cancel();
      return "size";
    }
    hash.update(value);
  }
  if (total !== expected.bytes) return "size";
  return hash.digest("hex") === expected.sha256 ? null : "digest";
}
