import { createHash, webcrypto } from "node:crypto";

import { beforeAll, describe, expect, it } from "vitest";

import { storedFileProblem } from "@/lib/tester-release.server";
import {
  RELEASE_MAX_BYTES,
  RELEASE_PUBLIC_JWK,
  manifestMessage,
  parseManifest,
  releaseFileProblem,
  releasePath,
  releaseVersionParts,
  verifyManifestSignature,
  type ReleaseManifest,
} from "@/lib/tester";

const sha = "a".repeat(64);
const algorithm = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };
type Jwk = { kty: string; n: string; e: string };
let testKey: Jwk;
let otherKey: Jwk;
let sign: (message: string) => Promise<string>;
let good: ReleaseManifest;

// Generated test keys only: the real private key is never in this project.
beforeAll(async () => {
  // The browser-like test environment has no Web Crypto signing; use the runtime's own.
  if (!globalThis.crypto?.subtle) Object.defineProperty(globalThis, "crypto", { value: webcrypto, configurable: true });
  const make = () => crypto.subtle.generateKey({ ...algorithm, modulusLength: 3072, publicExponent: new Uint8Array([1, 0, 1]) }, true, ["sign", "verify"]);
  const pick = async (key: CryptoKey): Promise<Jwk> => {
    const jwk = await crypto.subtle.exportKey("jwk", key);
    return { kty: jwk.kty!, n: jwk.n!, e: jwk.e! };
  };
  const [pair, other] = await Promise.all([make(), make()]);
  testKey = await pick(pair.publicKey);
  otherKey = await pick(other.publicKey);
  sign = async (message) => Buffer.from(await crypto.subtle.sign(algorithm, pair.privateKey, new TextEncoder().encode(message))).toString("base64");
  const body = { version: "0.20.12", bytes: 36_600_000, sha256: sha };
  good = { ...body, signature: await sign(manifestMessage(body)) };
}, 60_000);

describe("release versions and paths", () => {
  it("accepts canonical versions from 0.20.12 on", () => {
    for (const version of ["0.20.12", "0.20.13", "0.21.0", "1.0.0", "0.100.0", "9999.9999.9999"]) {
      expect(releaseVersionParts(version), version).not.toBeNull();
    }
    expect(releasePath("0.20.12")).toBe("windows-x64/SIXM_0.20.12_Windows_x64.zip");
  });

  it("refuses older, non-canonical or malformed versions", () => {
    for (const version of ["0.20.11", "0.20.5", "0.19.99", "0.20.012", "00.20.12", "0.20", "0.20.12.1", "0.20.12345", "v0.20.12", "0.20.12\n", " 0.20.12", "0.20.x", ""]) {
      expect(releaseVersionParts(version), JSON.stringify(version)).toBeNull();
    }
  });
});

describe("release manifest rules", () => {
  it("accepts exactly version, bytes, sha256 and signature", () => {
    expect(parseManifest(good)).toEqual({ ok: true, manifest: good });
    expect(good.signature).toHaveLength(512);
  });

  it("refuses extra, missing or wrongly typed fields", () => {
    const { signature: _signature, ...missing } = good;
    const bad: unknown[] = [
      null,
      [good],
      "text",
      missing,
      { ...good, url: "https://example.com/x.zip" },
      { ...good, version: "0.20.11" },
      { ...good, bytes: 0 },
      { ...good, bytes: RELEASE_MAX_BYTES + 1 },
      { ...good, bytes: 1.5 },
      { ...good, bytes: "36600000" },
      { ...good, sha256: sha.toUpperCase() },
      { ...good, sha256: sha.slice(1) },
      { ...good, signature: good.signature.slice(1) },
      { ...good, signature: `${good.signature.slice(0, 510)}==` },
      { ...good, signature: good.signature.replace(/[+/A-Za-z]/, "-") },
    ];
    for (const value of bad) expect(parseManifest(value).ok, JSON.stringify(value)?.slice(0, 80)).toBe(false);
    expect(parseManifest({ ...good, bytes: RELEASE_MAX_BYTES }).ok).toBe(true);
    expect(parseManifest({ ...good, bytes: 1 }).ok).toBe(true);
  });

  it("signs the fixed text with line feeds and a final line feed", () => {
    expect(manifestMessage(good)).toBe(`SIXM-WINDOWS-X64-V1\n0.20.12\n36600000\n${sha}\n`);
  });

  it("requires the ZIP to have the manifest's exact name and size", () => {
    expect(releaseFileProblem({ name: "SIXM_0.20.12_Windows_x64.zip", size: 36_600_000 }, good)).toBeNull();
    expect(releaseFileProblem({ name: "SIXM_0.20.13_Windows_x64.zip", size: 36_600_000 }, good)).not.toBeNull();
    expect(releaseFileProblem({ name: "sixm_0.20.12_windows_x64.zip", size: 36_600_000 }, good)).not.toBeNull();
    expect(releaseFileProblem({ name: "SIXM_0.20.12_Windows_x64.zip", size: 36_599_999 }, good)).not.toBeNull();
  });
});

describe("release signature", () => {
  it("accepts a manifest signed by the release key", async () => {
    expect(await verifyManifestSignature(good, testKey)).toBe(true);
  });

  it("refuses any changed field, a foreign key and the wrong signed text", async () => {
    expect(await verifyManifestSignature({ ...good, version: "0.20.13" }, testKey)).toBe(false);
    expect(await verifyManifestSignature({ ...good, bytes: good.bytes + 1 }, testKey)).toBe(false);
    expect(await verifyManifestSignature({ ...good, sha256: "b".repeat(64) }, testKey)).toBe(false);
    expect(await verifyManifestSignature(good, otherKey)).toBe(false);
    // A test-key signature is never valid for the real SIXM release key.
    expect(await verifyManifestSignature(good)).toBe(false);
    const noFinalLineFeed = await sign(manifestMessage(good).slice(0, -1));
    expect(await verifyManifestSignature({ ...good, signature: noFinalLineFeed }, testKey)).toBe(false);
    expect(await verifyManifestSignature({ ...good, signature: "A".repeat(512) }, testKey)).toBe(false);
  });

  it("uses the owner's 3072-bit public key", () => {
    expect(RELEASE_PUBLIC_JWK.e).toBe("AQAB");
    expect(Buffer.from(RELEASE_PUBLIC_JWK.n, "base64url")).toHaveLength(384);
    expect(Object.keys(RELEASE_PUBLIC_JWK).sort()).toEqual(["e", "kty", "n"]);
  });
});

describe("stored file verification", () => {
  const bytes = new Uint8Array(200_000).map((_, i) => i % 251);
  const expected = { bytes: bytes.byteLength, sha256: createHash("sha256").update(bytes).digest("hex") };

  it("accepts only the exact size and digest", async () => {
    expect(await storedFileProblem(new Response(bytes), expected)).toBeNull();
    expect(await storedFileProblem(new Response(bytes), { ...expected, sha256: sha })).toBe("digest");
    expect(await storedFileProblem(new Response(bytes.slice(1)), expected)).toBe("size");
    expect(await storedFileProblem(new Response(new Uint8Array(200_001)), expected)).toBe("size");
    expect(await storedFileProblem(new Response("no", { status: 404 }), expected)).toBe("missing");
  });
});
