import { describe, expect, it } from "vitest";

import { avatarExtension, avatarPathProblem, avatarSourceProblem, nameProblem } from "@/lib/profile";

const USER = "11111111-2222-4333-8444-555555555555";
const OTHER = "99999999-2222-4333-8444-555555555555";
const FILE = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee.webp";

describe("display name rules", () => {
  it("accepts 3 to 20 letters, numbers, underscores and hyphens", () => {
    for (const name of ["Ary", "Arya", "Muslon_99", "vice-city-rp", "A".repeat(20)]) {
      expect(nameProblem(name)).toBeNull();
    }
  });

  it("rejects names that are too short, too long or use other characters", () => {
    for (const name of ["", "ab", "A".repeat(21), "Arya S", "arya@mail.com", "Ärya", "a.b.c", "<b>x</b>"]) {
      expect(nameProblem(name)).not.toBeNull();
    }
  });

  it("rejects names that pass for SIXM or its staff, in any letter case", () => {
    for (const name of ["SIXM", "sixm", "Admin", "MODERATOR", "Support", "Rockstar"]) {
      expect(nameProblem(name)).not.toBeNull();
    }
  });
});

describe("profile picture rules", () => {
  it("accepts a generated file inside the account's own folder", () => {
    expect(avatarPathProblem(USER, `${USER}/${FILE}`)).toBeNull();
  });

  it("rejects another account's folder, nested paths and free file names", () => {
    for (const path of [
      `${OTHER}/${FILE}`,
      FILE,
      `${USER}/../${OTHER}/${FILE}`,
      `${USER}/sub/${FILE}`,
      `${USER}/avatar.webp`,
      `${USER}/${FILE.replace(".webp", ".svg")}`,
      `${USER}/${FILE}?x=1`,
    ]) {
      expect(avatarPathProblem(USER, path)).not.toBeNull();
    }
    expect(avatarPathProblem("", `/${FILE}`)).not.toBeNull();
  });

  it("only takes PNG, JPG and WebP pictures up to 10 MB", () => {
    expect(avatarSourceProblem({ type: "image/png", size: 1024 })).toBeNull();
    expect(avatarSourceProblem({ type: "image/svg+xml", size: 1024 })).not.toBeNull();
    expect(avatarSourceProblem({ type: "image/gif", size: 1024 })).not.toBeNull();
    expect(avatarSourceProblem({ type: "image/jpeg", size: 10 * 1024 * 1024 + 1 })).not.toBeNull();
    expect(avatarExtension("image/webp")).toBe("webp");
    expect(avatarExtension("image/gif")).toBeNull();
  });
});
