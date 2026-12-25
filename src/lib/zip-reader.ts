// Minimal read-only ZIP reader for the browser. It reads the file list from the end of the archive and
// unpacks only the entries asked for, up to a byte limit, so a large or hostile archive never fills memory.
// Nothing is written anywhere and entry names are treated as plain text.

export class ZipError extends Error {}

export type ZipEntry = { path: string; size: number; offset: number; packed: number; method: number; encrypted: boolean };

const MAX_DIRECTORY = 48 * 1024 * 1024;

async function bytes(file: Blob, start: number, end: number): Promise<DataView> {
  return new DataView(await file.slice(start, end).arrayBuffer());
}

export async function readZipEntries(file: Blob, maxEntries: number): Promise<{ entries: ZipEntry[]; truncated: boolean }> {
  const tailStart = Math.max(0, file.size - 65_557);
  const tail = await bytes(file, tailStart, file.size);
  let end = -1;
  for (let index = tail.byteLength - 22; index >= 0; index -= 1) {
    if (tail.getUint32(index, true) === 0x06054b50) {
      end = index;
      break;
    }
  }
  if (end < 0) throw new ZipError("This file is not a ZIP archive.");
  const total = tail.getUint16(end + 10, true);
  const size = tail.getUint32(end + 12, true);
  const offset = tail.getUint32(end + 16, true);
  if (total === 0xffff || size === 0xffffffff || offset === 0xffffffff) {
    throw new ZipError("This ZIP is too large to read here. Choose the server folder instead.");
  }
  if (size > MAX_DIRECTORY || offset + size > file.size) throw new ZipError("This ZIP could not be read.");

  const directory = await bytes(file, offset, offset + size);
  const decoder = new TextDecoder();
  const entries: ZipEntry[] = [];
  let at = 0;
  let truncated = false;
  while (at + 46 <= directory.byteLength && directory.getUint32(at, true) === 0x02014b50) {
    const nameLength = directory.getUint16(at + 28, true);
    const next = at + 46 + nameLength + directory.getUint16(at + 30, true) + directory.getUint16(at + 32, true);
    if (next > directory.byteLength) break;
    const path = decoder.decode(new Uint8Array(directory.buffer, directory.byteOffset + at + 46, nameLength));
    if (!path.endsWith("/")) {
      if (entries.length >= maxEntries) {
        truncated = true;
        break;
      }
      entries.push({
        path,
        size: directory.getUint32(at + 24, true),
        packed: directory.getUint32(at + 20, true),
        offset: directory.getUint32(at + 42, true),
        method: directory.getUint16(at + 10, true),
        encrypted: (directory.getUint16(at + 8, true) & 1) === 1,
      });
    }
    at = next;
  }
  return { entries, truncated };
}

/** The first `limit` bytes of an entry as text; null when it is encrypted, damaged or uses another packing method. */
export async function readZipText(file: Blob, entry: ZipEntry, limit: number): Promise<string | null> {
  if (entry.encrypted || (entry.method !== 0 && entry.method !== 8)) return null;
  if (entry.offset + 30 > file.size) return null;
  const header = await bytes(file, entry.offset, entry.offset + 30);
  if (header.getUint32(0, true) !== 0x04034b50) return null;
  const start = entry.offset + 30 + header.getUint16(26, true) + header.getUint16(28, true);
  if (start + entry.packed > file.size) return null;
  if (entry.method === 0) return file.slice(start, start + Math.min(entry.packed, limit)).text();

  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    const reader = file.slice(start, start + entry.packed).stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader();
    while (length < limit) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      length += value.byteLength;
    }
    await reader.cancel().catch(() => undefined);
  } catch {
    if (!chunks.length) return null;
  }
  const joined = new Uint8Array(Math.min(length, limit));
  let position = 0;
  for (const chunk of chunks) {
    const part = chunk.subarray(0, joined.byteLength - position);
    joined.set(part, position);
    position += part.byteLength;
    if (position >= joined.byteLength) break;
  }
  return new TextDecoder().decode(joined);
}
