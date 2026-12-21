import { describe, expect, it } from "vitest";

import {
  MAX_FILE_BYTES,
  cleanSearch,
  isDownloadable,
  listingSchema,
  relocatedFilePath,
  slugify,
  statusAfterNewVersion,
  statusAfterReview,
  validateScriptFile,
  versionSchema,
} from "@/lib/marketplace";

describe("marketplace review rules", () => {
  it("lists a script only after an admin approves it", () => {
    expect(statusAfterReview("pending", true)).toBe("approved");
    expect(statusAfterReview("pending", false)).toBe("rejected");
    expect(isDownloadable("pending", "pending")).toBe(false);
    expect(isDownloadable("approved", "pending")).toBe(false);
    expect(isDownloadable("approved", "approved")).toBe(true);
  });

  it("keeps a live script live when a later version is rejected or approved", () => {
    expect(statusAfterReview("approved", false)).toBe("approved");
    expect(statusAfterReview("unpublished", true)).toBe("unpublished");
  });

  it("sends a rejected script back to review, never straight to live, on a new upload", () => {
    expect(statusAfterNewVersion("rejected")).toBe("pending");
    expect(statusAfterNewVersion("approved")).toBe("approved");
    expect(statusAfterNewVersion("unpublished")).toBe("unpublished");
  });

  it("does not offer hidden scripts for download", () => {
    expect(isDownloadable("unpublished", "approved")).toBe(false);
    expect(isDownloadable("rejected", "approved")).toBe(false);
  });
});

describe("marketplace uploads and listings", () => {
  it("accepts only non-empty .zip files of up to 50 MB", () => {
    expect(validateScriptFile({ name: "script.zip", size: 1024 })).toBeNull();
    expect(validateScriptFile({ name: "script.ZIP", size: MAX_FILE_BYTES })).toBeNull();
    expect(validateScriptFile({ name: "script.exe", size: 1024 })).not.toBeNull();
    expect(validateScriptFile({ name: "script.zip", size: 0 })).not.toBeNull();
    expect(validateScriptFile({ name: "script.zip", size: MAX_FILE_BYTES + 1 })).not.toBeNull();
  });

  it("requires a category from the list and real text", () => {
    const listing = { title: "Taxi job", summary: "A simple taxi job.", description: "Drive passengers around the city for pay.", installGuide: "", category: "Jobs" };
    expect(listingSchema.safeParse(listing).success).toBe(true);
    expect(listingSchema.safeParse({ ...listing, category: "Cheats" }).success).toBe(false);
    expect(listingSchema.safeParse({ ...listing, title: "x" }).success).toBe(false);
  });

  it("requires numeric version numbers", () => {
    expect(versionSchema.safeParse({ version: "1.0.0", changelog: "" }).success).toBe(true);
    expect(versionSchema.safeParse({ version: "1.2", changelog: "" }).success).toBe(true);
    expect(versionSchema.safeParse({ version: "latest", changelog: "" }).success).toBe(false);
  });

  it("builds safe page addresses and search text", () => {
    expect(slugify("  Taxi Job: Déluxe!  ")).toBe("taxi-job-deluxe");
    expect(slugify("!!!")).toBe("script");
    expect(cleanSearch("taxi%,title.eq.(x)")).toBe("taxi title eq x");
  });
});

describe("withdrawn downloads", () => {
  it("moves a hidden script's file to a new path inside the same creator folder", () => {
    const next = relocatedFilePath("user-1/old-file.zip", "new-id");
    expect(next).toBe("user-1/new-id.zip");
    expect(next).not.toBe("user-1/old-file.zip");
  });
});
