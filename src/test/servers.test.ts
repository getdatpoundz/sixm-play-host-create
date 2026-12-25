import { describe, expect, it } from "vitest";

import {
  LICENSE_PATTERN,
  effectiveCapacity,
  formatPrice,
  maskedLicense,
  newServerSchema,
  planSelectable,
  seatsProblem,
  slotLabel,
  slotStatus,
  slugify,
} from "@/lib/servers";

const base = { name: "Vice Nights", slug: "vice-nights", description: "", mode: "rp" as const, region: "", language: "", seats: 32, discordUrl: "" };

describe("server capacity", () => {
  it("offers the lowest of the plan limit, the mode limit and the configured seats", () => {
    expect(effectiveCapacity(16, "rp", 32)).toBe(16);
    expect(effectiveCapacity(64, "rp", 32)).toBe(32);
    expect(effectiveCapacity(128, "freeroam", 20)).toBe(20);
    expect(effectiveCapacity(128, "duo", 2)).toBe(2);
    expect(effectiveCapacity(128, "squad", 4)).toBe(4);
  });

  it("never lets a plan raise capacity above what SIXM runs today", () => {
    expect(effectiveCapacity(128, "rp", 128)).toBe(32);
    expect(slotStatus({ slotLimit: 16 })).toBe("Live");
    expect(slotStatus({ slotLimit: 64 })).toBe("Planned");
    expect(slotStatus({ slotLimit: 128 })).toBe("Planned");
  });

  it("accepts only the real seat range of each mode", () => {
    expect(seatsProblem("rp", 2)).toBeNull();
    expect(seatsProblem("rp", 32)).toBeNull();
    expect(seatsProblem("rp", 33)).not.toBeNull();
    expect(seatsProblem("rp", 1)).not.toBeNull();
    expect(seatsProblem("freeroam", 64)).not.toBeNull();
    expect(seatsProblem("duo", 2)).toBeNull();
    expect(seatsProblem("duo", 3)).not.toBeNull();
    expect(seatsProblem("squad", 4)).toBeNull();
    expect(seatsProblem("squad", 32)).not.toBeNull();
    expect(newServerSchema.safeParse({ ...base, seats: 128 }).success).toBe(false);
    expect(newServerSchema.safeParse(base).success).toBe(true);
  });
});

describe("plans", () => {
  it("lets only a free plan be chosen while billing is closed", () => {
    expect(planSelectable({ priceCents: 0, purchasable: true })).toBe(true);
    expect(planSelectable({ priceCents: 1900, purchasable: false })).toBe(false);
    expect(planSelectable({ priceCents: 4900, purchasable: true })).toBe(false);
  });

  it("shows the owner's prices and slot labels", () => {
    expect(formatPrice(0)).toBe("$0");
    expect(formatPrice(1900)).toBe("$19");
    expect(formatPrice(4900)).toBe("$49");
    expect(formatPrice(1950)).toBe("$19.50");
    expect(slotLabel({ slotLimit: 128, slotsOpenEnded: true })).toBe("128+");
    expect(slotLabel({ slotLimit: 64, slotsOpenEnded: false })).toBe("64");
  });
});

describe("server details and licenses", () => {
  it("builds and checks address names", () => {
    expect(slugify("  Vice Nights RP! ")).toBe("vice-nights-rp");
    expect(newServerSchema.safeParse({ ...base, slug: "Bad Slug" }).success).toBe(false);
    expect(newServerSchema.safeParse({ ...base, slug: "-bad" }).success).toBe(false);
  });

  it("accepts only Discord invite links", () => {
    expect(newServerSchema.safeParse({ ...base, discordUrl: "https://discord.gg/abc123" }).success).toBe(true);
    expect(newServerSchema.safeParse({ ...base, discordUrl: "https://example.com/discord" }).success).toBe(false);
    expect(newServerSchema.safeParse({ ...base, discordUrl: "javascript:alert(1)" }).success).toBe(false);
  });

  it("rejects fields the form does not have, such as an owner or plan", () => {
    expect(newServerSchema.safeParse({ ...base, ownerId: "x" }).success).toBe(false);
    expect(newServerSchema.safeParse({ ...base, planId: "network" }).success).toBe(false);
  });

  it("masks a stored license down to its last four characters", () => {
    expect(maskedLicense("9f3a")).toMatch(/^sixm_live_•+9f3a$/);
    expect(maskedLicense(null)).toBe("No license issued");
    expect(LICENSE_PATTERN.test(`sixm_live_${"a".repeat(40)}`)).toBe(true);
    expect(LICENSE_PATTERN.test("sixm_live_short")).toBe(false);
  });
});
