import { describe, expect, it } from "vitest";

import { blockedReason } from "@/lib/admin";
import {
  TESTER_FILE,
  TESTER_FILE_BYTES,
  TESTER_FILE_SHA256,
  buildFileProblem,
  canDownloadBuild,
  canRequestAccess,
  hashProblem,
  testerAccess,
  toHex,
} from "@/lib/tester";

describe("tester access rules", () => {
  it("gives a regular signup no tester access, only the option to ask", () => {
    const access = testerAccess({ admin: false, status: null });
    expect(access).toBe("none");
    expect(canDownloadBuild(access)).toBe(false);
    expect(canRequestAccess(access)).toBe(true);
  });

  it("lets an account ask only once and never download while pending or revoked", () => {
    for (const status of ["pending", "revoked"]) {
      const access = testerAccess({ admin: false, status });
      expect(canRequestAccess(access)).toBe(false);
      expect(canDownloadBuild(access)).toBe(false);
    }
  });

  it("lets approved testers and admins download", () => {
    expect(canDownloadBuild(testerAccess({ admin: false, status: "approved" }))).toBe(true);
    expect(canDownloadBuild(testerAccess({ admin: true, status: null }))).toBe(true);
    expect(canDownloadBuild(testerAccess({ admin: true, status: "revoked" }))).toBe(true);
  });

  it("treats an unknown stored status as no access", () => {
    expect(testerAccess({ admin: false, status: "vip" })).toBe("none");
  });
});

describe("tester build file check", () => {
  it("accepts only the exact file name and byte length", () => {
    expect(TESTER_FILE).toBe("SIXM_0.20.5_Windows_x64.zip");
    expect(TESTER_FILE_BYTES).toBe(36644739);
    expect(buildFileProblem({ name: TESTER_FILE, size: TESTER_FILE_BYTES })).toBeNull();
    expect(buildFileProblem({ name: "sixm_0.20.5_windows_x64.zip", size: TESTER_FILE_BYTES })).not.toBeNull();
    expect(buildFileProblem({ name: `folder/${TESTER_FILE}`, size: TESTER_FILE_BYTES })).not.toBeNull();
    expect(buildFileProblem({ name: TESTER_FILE, size: TESTER_FILE_BYTES - 1 })).not.toBeNull();
  });

  it("accepts only the published SHA-256 checksum", () => {
    expect(TESTER_FILE_SHA256).toBe("db3c9dafcc8e57e5bc7f03cd2e7cb24727bb56b372e8e76b0c12833c4cc42d79");
    expect(hashProblem(TESTER_FILE_SHA256.toUpperCase())).toBeNull();
    expect(hashProblem(TESTER_FILE_SHA256.replace("d", "e"))).not.toBeNull();
    expect(toHex(new Uint8Array([0, 15, 255]).buffer)).toBe("000fff");
  });
});

describe("admin tester actions", () => {
  const member = { isSelf: false, admin: false, confirmed: true, scripts: 0 };

  it("grants to any registered account that is not already a tester", () => {
    expect(blockedReason("grant_tester", { ...member, tester: null })).toBeNull();
    expect(blockedReason("grant_tester", { ...member, confirmed: false, tester: "pending" })).toBeNull();
    expect(blockedReason("grant_tester", { ...member, tester: "revoked" })).toBeNull();
    expect(blockedReason("grant_tester", { ...member, tester: "approved" })).not.toBeNull();
  });

  it("revokes only an approved tester", () => {
    expect(blockedReason("revoke_tester", { ...member, tester: "approved" })).toBeNull();
    expect(blockedReason("revoke_tester", { ...member, tester: "pending" })).not.toBeNull();
    expect(blockedReason("revoke_tester", { ...member, tester: null })).not.toBeNull();
  });
});
