/** Web Crypto only, including on the published Worker. Never log any input or output. */
export function randomOpaque(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (v) => v.toString(16).padStart(2, "0")).join("");
}

export async function digest(value: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), (v) => v.toString(16).padStart(2, "0")).join("");
}

function base64(bytes: Uint8Array): string { return btoa(Array.from(bytes, (v) => String.fromCharCode(v)).join("")); }
function unbase64(value: string): Uint8Array { return Uint8Array.from(atob(value), (v) => v.charCodeAt(0)); }

export async function pkceChallenge(verifier: string): Promise<string> {
  return base64(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))))
    .replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

async function encryptionKey(secret: string): Promise<CryptoKey> {
  if (secret.length < 64) throw new Error("Discord encryption is not configured.");
  return crypto.subtle.importKey("raw", await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret)), "AES-GCM", false, ["encrypt", "decrypt"]);
}

export async function encrypt(value: string, binding: string, secret: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: new TextEncoder().encode(binding) },
    await encryptionKey(secret), new TextEncoder().encode(value));
  return `v1.${base64(iv)}.${base64(new Uint8Array(data))}`;
}

export async function decrypt(value: string, binding: string, secret: string): Promise<string> {
  const [version, iv, data, extra] = value.split(".");
  if (version !== "v1" || !iv || !data || extra) throw new Error("Discord connection could not be read.");
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unbase64(iv) as Uint8Array<ArrayBuffer>,
    additionalData: new TextEncoder().encode(binding) }, await encryptionKey(secret), unbase64(data) as Uint8Array<ArrayBuffer>);
  return new TextDecoder().decode(plain);
}