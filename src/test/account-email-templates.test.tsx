// @vitest-environment node
import { render, toPlainText } from "@react-email/render";
import { describe, expect, it } from "vitest";

import { CONFIRMATION_PATH, PRODUCTION_ORIGIN } from "@/lib/account";
import { SignupEmail } from "@/lib/email-templates/signup";
import { WelcomeEmail } from "@/lib/email-templates/welcome";
import { DISCORD_URL } from "@/lib/site";

const confirmationUrl = "https://example.test/confirm?code=example&redirect=%2Faccount";
const signup = (
  <SignupEmail
    siteName="SIXM"
    siteUrl={PRODUCTION_ORIGIN}
    recipient="player+beta@example.test"
    confirmationUrl={confirmationUrl}
  />
);
const status = "You were selected in the beta draw. Tester access is awaiting approval.";
const welcome = <WelcomeEmail status={status} />;

describe("SIXM account templates", () => {
  it("uses the supplied confirmation URL on both links and in plain text", async () => {
    const html = await render(signup);
    const text = toPlainText(html);
    expect(html.split(`href="${confirmationUrl.replace("&", "&amp;")}"`)).toHaveLength(3);
    expect(text).toContain(confirmationUrl);
    expect(text).toContain("player+beta@example.test");
    expect(text).toContain("Verify email address");
    expect(text).not.toContain("Email verified");
    expect(html).not.toContain(DISCORD_URL);
  });

  it("keeps the tester status and live links readable without images", async () => {
    const html = await render(welcome);
    const text = toPlainText(html);
    for (const body of [html, text]) {
      expect(body).toContain(status);
      expect(body).toContain(PRODUCTION_ORIGIN + CONFIRMATION_PATH);
      expect(body).toContain(DISCORD_URL);
      expect(body).toContain("Manage email preferences");
      expect(body).not.toContain(confirmationUrl);
    }
    expect(text).toContain("Email verified");
  });

  it("uses absolute image URLs and keeps the text outside the artwork", async () => {
    for (const email of [signup, welcome]) {
      const html = await render(email);
      expect(html).toContain(`src="${PRODUCTION_ORIGIN}/email/sixm-lockup.png"`);
      expect(html).toContain(`src="${PRODUCTION_ORIGIN}/email/sixm-racing-snail.png"`);
      expect(html).toContain('alt="SIXM"');
      expect(html).not.toMatch(/<svg|data:image|var\(--/i);
    }
  });
});
