import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";

import logo from "@/assets/sixm-logo.png.asset.json";
import { CONFIRMATION_PATH, PRODUCTION_ORIGIN } from "@/lib/account";
import { DISCORD_URL } from "@/lib/site";

export function WelcomeEmail({ status }: { status: string }) {
  return (
    <Html lang="en" dir="ltr">
      <Head />
      <Preview>Your email is verified. Check your SIXM beta status.</Preview>
      <Body
        style={{ backgroundColor: "#1b1d21", margin: 0, fontFamily: "Barlow, Arial, sans-serif" }}
      >
        <Container
          style={{
            maxWidth: "540px",
            margin: "32px auto",
            backgroundColor: "#24262b",
            color: "#e5e7eb",
          }}
        >
          <Section style={{ padding: "32px 28px", borderTop: "4px solid #c7f227" }}>
            <Img src={new URL(logo.url, PRODUCTION_ORIGIN).href} width="140" alt="SIXM" />
            <Heading style={{ color: "#ffffff", fontSize: "30px", margin: "28px 0 8px" }}>
              Welcome to SIXM
            </Heading>
            <Text style={{ fontSize: "16px", margin: 0 }}>
              Your email is verified and your account is ready.
            </Text>
            <Heading as="h2" style={{ fontSize: "18px", margin: "28px 0 8px" }}>
              Beta tester status
            </Heading>
            <Text style={{ fontSize: "16px", margin: "0 0 20px" }}>{status}</Text>
            <Button
              href={PRODUCTION_ORIGIN + CONFIRMATION_PATH}
              style={{
                backgroundColor: "#c7f227",
                color: "#172b25",
                padding: "14px 20px",
                fontWeight: 700,
                borderRadius: "4px",
              }}
            >
              View beta status
            </Button>
            <Text style={{ fontSize: "15px", margin: "24px 0 0" }}>
              Need to connect Discord?{" "}
              <Link style={{ color: "#c7f227" }} href={DISCORD_URL}>
                Join the SIXM Discord
              </Link>{" "}
              and link the same Discord account in your SIXM profile.
            </Text>
          </Section>
          <Section style={{ backgroundColor: "#1b1d21", padding: "16px 28px" }}>
            <Text style={{ color: "#b8bbc2", fontSize: "13px", margin: 0 }}>
              This email confirms your SIXM account. Manage optional emails in{" "}
              <Link style={{ color: "#c7f227" }} href={PRODUCTION_ORIGIN + "/account"}>
                your account
              </Link>
              .
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
