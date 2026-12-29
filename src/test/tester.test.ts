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
  milestoneProgress,
  parseTicketProgress,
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

describe("beta tickets", () => {
  const answer = (qualified: number) => ({ code: "ABCDEFGH", base: 1, qualified, tickets: 1 + qualified, awaiting_discord: 0, awaiting_email: 0, complete: true, needs_name: false, needs_discord: false, entered: true, selected: false });

  it("gives one ticket for the signup and one per qualified referral, without a cap", () => {
    for (const [qualified, tickets] of [[0, 1], [1, 2], [4, 5], [5, 6], [6, 7], [50, 51], [250, 251]] as const) {
      expect(parseTicketProgress(answer(qualified))?.tickets).toBe(tickets);
    }
  });

  it("keeps the base ticket while referrals wait for email or Discord", () => {
    expect(parseTicketProgress({ ...answer(0), awaiting_discord: 3, awaiting_email: 2 })).toEqual({
      code: "ABCDEFGH", tickets: 1, qualified: 0, awaitingDiscord: 3, awaitingEmail: 2, complete: true, needsName: false, needsDiscord: false, entered: true, selected: false,
    });
  });

  it("gives an unfinished new signup no ticket, whatever it has invited", () => {
    const unfinished = { ...answer(2), base: 0, tickets: 0, complete: false, needs_discord: true };
    expect(parseTicketProgress(unfinished)).toMatchObject({ tickets: 0, complete: false, needsDiscord: true });
    expect(parseTicketProgress({ ...unfinished, tickets: 3 })).toBeNull();
  });

  it("shows no total when the answer is missing, malformed or does not add up", () => {
    expect(parseTicketProgress(null)).toBeNull();
    expect(parseTicketProgress({ ...answer(1), code: "nope" })).toBeNull();
    expect(parseTicketProgress({ ...answer(1), tickets: 9 })).toBeNull();
    expect(parseTicketProgress({ ...answer(1), awaiting_discord: -1 })).toBeNull();
  });

  it("points to the next of 1, 3, 5, 10, 25 and 50 and stops after the last", () => {
    const expected: [number, number | null, number][] = [[0, 1, 1], [1, 3, 2], [4, 5, 1], [5, 10, 5], [6, 10, 4], [24, 25, 1], [49, 50, 1], [50, null, 0], [80, null, 0]];
    for (const [qualified, next, left] of expected) expect(milestoneProgress(qualified)).toMatchObject({ next, left });
  });

  it("accepts only real invite codes from a link", () => {
    expect(cleanInviteCode("abcdefgh")).toBe("ABCDEFGH");
    expect(cleanInviteCode("ABCDEFG")).toBeNull();
    expect(cleanInviteCode("ABCDEFGI")).toBeNull();
    expect(cleanInviteCode("ABCD EFG")).toBeNull();
    expect(cleanInviteCode(12345678)).toBeNull();
  });

  it("builds the invite link on the public site", () => {
    expect(inviteLink("ABCDEFGH")).toBe("https://joinsixm.com/account?mode=signup&invite=ABCDEFGH");
  });
});

describe("admin tester actions", () => {
  const member = { isSelf: false, admin: false, confirmed: true, scripts: 0 };

  it("approves only a confirmed account that is waiting, whatever its referrals", () => {
    expect(blockedReason("grant_tester", { ...member, tester: null })).not.toBeNull();
    expect(blockedReason("grant_tester", { ...member, confirmed: false, tester: "pending" })).not.toBeNull();
    expect(blockedReason("grant_tester", { ...member, tester: "revoked" })).not.toBeNull();
    expect(blockedReason("grant_tester", { ...member, tester: "approved" })).not.toBeNull();
    expect(blockedReason("grant_tester", { ...member, tester: "pending" })).toBeNull();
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
