import { describe, expect, it } from "vitest";

import { blockedReason } from "@/lib/admin";
import {
  TESTER_FILE,
  TESTER_FILE_BYTES,
  TESTER_FILE_SHA256,
  buildFileProblem,
  canDownloadBuild,
  cleanInviteCode,
  hashProblem,
  inviteLink,
  invitesLeft,
  parseInviteProgress,
  testerAccess,
  toHex,
} from "@/lib/tester";

describe("tester access rules", () => {
  it("gives a regular signup no beta access", () => {
    const access = testerAccess({ admin: false, status: null });
    expect(access).toBe("none");
    expect(canDownloadBuild(access)).toBe(false);
  });

  it("never lets a waiting or denied account download", () => {
    for (const status of ["pending", "revoked"]) {
      expect(canDownloadBuild(testerAccess({ admin: false, status }))).toBe(false);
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

describe("beta invites", () => {
  it("needs five invites with both email and Discord verified", () => {
    expect(invitesLeft({ qualified: 0, required: 5 })).toBe(5);
    expect(invitesLeft({ qualified: 4, required: 5 })).toBe(1);
    expect(invitesLeft({ qualified: 5, required: 5 })).toBe(0);
    expect(invitesLeft({ qualified: 9, required: 5 })).toBe(0);
    const emailOnly = parseInviteProgress({ code: "ABCDEFGH", confirmed: 5, required: 5 });
    expect(emailOnly).not.toBeNull();
    expect(invitesLeft(emailOnly!)).toBe(5);
  });

  it("accepts only real invite codes from a link", () => {
    expect(cleanInviteCode("abcdefgh")).toBe("ABCDEFGH");
    expect(cleanInviteCode("ABCDEFG")).toBeNull();
    expect(cleanInviteCode("ABCDEFGI")).toBeNull();
    expect(cleanInviteCode("ABCD EFG")).toBeNull();
    expect(cleanInviteCode(12345678)).toBeNull();
  });

  it("builds the invite link on the public site and reads the database answer strictly", () => {
    expect(inviteLink("ABCDEFGH")).toBe("https://joinsixm.com/account?mode=signup&invite=ABCDEFGH");
    expect(parseInviteProgress({ code: "ABCDEFGH", confirmed: 2, qualified: 1, required: 5 })).toEqual({ code: "ABCDEFGH", confirmed: 2, qualified: 1, recheck: 0, required: 5 });
    expect(parseInviteProgress({ code: "ABCDEFGH", confirmed: 5, qualified: 1, recheck: 4, required: 5 })?.recheck).toBe(4);
    expect(parseInviteProgress(null)).toBeNull();
    expect(parseInviteProgress({ code: "nope", confirmed: 2, required: 5 })).toBeNull();
  });
});

describe("admin tester actions", () => {
  const member = { isSelf: false, admin: false, confirmed: true, scripts: 0 };

  it("allows confirmed pending accounts to start a fresh approval check regardless of cached counts", () => {
    expect(blockedReason("grant_tester", { ...member, tester: null })).not.toBeNull();
    expect(blockedReason("grant_tester", { ...member, confirmed: false, tester: "pending" })).not.toBeNull();
    expect(blockedReason("grant_tester", { ...member, tester: "revoked" })).not.toBeNull();
    expect(blockedReason("grant_tester", { ...member, tester: "approved" })).not.toBeNull();
    expect(blockedReason("grant_tester", { ...member, tester: "pending", qualifiedInvites: 0 })).toBeNull();
    expect(blockedReason("grant_tester", { ...member, tester: "pending", qualifiedInvites: 5 })).toBeNull();
  });

  it("denies only an account that is waiting for review", () => {
    expect(blockedReason("deny_tester", { ...member, tester: "pending" })).toBeNull();
    expect(blockedReason("deny_tester", { ...member, tester: "approved" })).not.toBeNull();
    expect(blockedReason("deny_tester", { ...member, tester: "revoked" })).not.toBeNull();
    expect(blockedReason("deny_tester", { ...member, tester: null })).not.toBeNull();
  });

  it("revokes only an approved tester", () => {
    expect(blockedReason("revoke_tester", { ...member, tester: "approved" })).toBeNull();
    expect(blockedReason("revoke_tester", { ...member, tester: "pending" })).not.toBeNull();
    expect(blockedReason("revoke_tester", { ...member, tester: null })).not.toBeNull();
  });
});
