import { describe, expect, it } from "vitest";

import { authRedirectBase, readAuthLanding } from "@/lib/account";

describe("account email redirects", () => {
  it("lands on https://joinsixm.com from every live host", () => {
    for (const host of ["joinsixm.com", "www.joinsixm.com", "sixm-play-host-create.lovable.app"]) {
      expect(authRedirectBase(host, `https://${host}`)).toBe("https://joinsixm.com");
    }
  });

  it("stays on the preview or local address while testing there", () => {
    const preview = "id-preview--317d45da-dd15-4503-8dd5-c21a77aeb4cf.lovable.app";
    expect(authRedirectBase(preview, `https://${preview}`)).toBe(`https://${preview}`);
    expect(authRedirectBase("localhost", "http://localhost:8080")).toBe("http://localhost:8080");
  });

  it("recognises this project's numbered draft host without trusting unrelated lookalikes", () => {
    const draft = "id-preview-1--317d45da-dd15-4503-8dd5-c21a77aeb4cf.lovable.app";
    expect(authRedirectBase(draft, `https://${draft}`)).toBe(`https://${draft}`);

    const unrelated = [
      "id-preview-1--00000000-0000-0000-0000-000000000000.lovable.app",
      `${draft}.example.com`,
      `not-${draft}`,
    ];
    for (const host of unrelated) {
      expect(authRedirectBase(host, `https://${host}`)).toBe("https://joinsixm.com");
    }
  });
});

describe("email link landing", () => {
  it("recognises an implicit recovery link issued for the launcher", () => {
    const landing = readAuthLanding("#access_token=aaa&refresh_token=bbb&type=recovery&expires_in=3600");
    expect(landing).toEqual({ recovery: true, accessToken: "aaa", refreshToken: "bbb", error: null });
  });

  it("does not treat a sign-up confirmation as a password recovery", () => {
    expect(readAuthLanding("#access_token=aaa&refresh_token=bbb&type=signup").recovery).toBe(false);
  });

  it("requires both tokens before starting a recovery", () => {
    const landing = readAuthLanding("#access_token=aaa&type=recovery");
    expect(landing.recovery).toBe(false);
    expect(landing.accessToken).toBeNull();
  });

  it("reports an expired link", () => {
    expect(readAuthLanding("#error=access_denied&error_code=otp_expired").error).toBe("otp_expired");
    expect(readAuthLanding("", "").error).toBeNull();
  });
});
