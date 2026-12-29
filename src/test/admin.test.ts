import { describe, expect, it } from "vitest";

import { accountsToCsv, blockedReason, type AccountRow } from "@/lib/admin";

const member = { isSelf: false, admin: false, confirmed: true, scripts: 0 };

describe("admin account rules", () => {
  it("lets an admin suspend, delete and promote an ordinary confirmed member", () => {
    expect(blockedReason("suspend", member)).toBeNull();
    expect(blockedReason("delete", member)).toBeNull();
    expect(blockedReason("grant_admin", member)).toBeNull();
  });

  it("never lets admins lock themselves out", () => {
    const self = { ...member, isSelf: true, admin: true };
    expect(blockedReason("suspend", self)).not.toBeNull();
    expect(blockedReason("delete", self)).not.toBeNull();
    expect(blockedReason("revoke_admin", self)).not.toBeNull();
  });

  it("requires admin access to be removed before another admin is suspended or deleted", () => {
    const other = { ...member, admin: true };
    expect(blockedReason("suspend", other)).not.toBeNull();
    expect(blockedReason("delete", other)).not.toBeNull();
    expect(blockedReason("revoke_admin", other)).toBeNull();
  });

  it("does not delete an account that still has marketplace scripts", () => {
    expect(blockedReason("delete", { ...member, scripts: 2 })).not.toBeNull();
    expect(blockedReason("suspend", { ...member, scripts: 2 })).toBeNull();
  });

  it("gives admin access only to confirmed emails", () => {
    expect(blockedReason("grant_admin", { ...member, confirmed: false })).not.toBeNull();
  });
});

describe("signup export", () => {
  const row: AccountRow = {
    id: "1",
    email: "player@example.com",
    registeredAt: "2026-12-01T10:00:00Z",
    confirmed: true,
    lastSeenAt: null,
    suspended: false,
    admin: false,
    scripts: 0,
    tester: null,
    invites: 0,
    qualifiedInvites: 0,
    tickets: 1,
    selected: false,
    discord: null,
  };

  it("writes one line per account under a header", () => {
    expect(accountsToCsv([row])).toBe(
      "email,registered_at,email_confirmed,last_sign_in_at,suspended,admin,scripts,discord,discord_name\r\nplayer@example.com,2026-12-01T10:00:00Z,yes,,no,no,0,not_connected,\r\n",
    );
  });

  it("tells connected accounts in the Discord server from those outside it", () => {
    const discord = { member: true, name: "arya", checkedAt: "2026-12-29T10:00:00Z" };
    expect(accountsToCsv([{ ...row, discord }])).toContain(",in_server,arya\r\n");
    expect(accountsToCsv([{ ...row, discord: { ...discord, member: false } }])).toContain(",connected_not_in_server,arya\r\n");
  });

  it("neutralises values a spreadsheet would run as a formula and quotes commas", () => {
    const csv = accountsToCsv([{ ...row, email: '=cmd,"x"@example.com' }]);
    expect(csv).toContain(`"'=cmd,""x""@example.com"`);
  });
});
