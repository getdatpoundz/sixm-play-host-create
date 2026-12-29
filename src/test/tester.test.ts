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
  profileMilestone,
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
  const answer = (qualified: number, bonus = 0) => ({ code: "ABCDEFGH", base: 1, bonus, bonus_enabled: true, qualified, tickets: 1 + bonus + qualified,
    awaiting_discord: 0, awaiting_email: 0, needs_name: false, linked: bonus === 1, member: bonus === 1, entered: true, selected: false });

  it("gives 1 for the account, 1 for Discord and 1 per qualified referral, without a cap", () => {
    for (const [qualified, bonus, tickets] of [[0, 0, 1], [0, 1, 2], [5, 1, 7], [5, 0, 6], [250, 1, 252]] as const) {
      expect(parseTicketProgress(answer(qualified, bonus))?.tickets).toBe(tickets);
    }
  });

  it("never shows a bonus that is off, unverified or counted twice", () => {
    expect(parseTicketProgress({ ...answer(0, 1), bonus_enabled: false })).toBeNull();
    expect(parseTicketProgress({ ...answer(0, 1), member: false })).toBeNull();
    expect(parseTicketProgress({ ...answer(0, 1), bonus: 2, tickets: 3 })).toBeNull();
  });

  it("measures the profile at 50, 75 and 100 percent and points to the next step", () => {
    expect(profileMilestone({ linked: false, member: false })).toMatchObject({ percent: 50, next: "discord" });
    expect(profileMilestone({ linked: true, member: false })).toMatchObject({ percent: 75, next: "server" });
    expect(profileMilestone({ linked: true, member: true })).toMatchObject({ percent: 100, next: null });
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
