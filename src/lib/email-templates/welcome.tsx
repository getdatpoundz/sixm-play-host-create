import { Heading, Link, Text } from "@react-email/components";

import { CONFIRMATION_PATH, PRODUCTION_ORIGIN } from "@/lib/account";
import { DISCORD_URL } from "@/lib/site";

import { AccountEmail, EmailAction } from "./account-email";
import { copy, inlineLink, small } from "./account-email.styles";

export function WelcomeEmail({ status }: { status: string }) {
  return (
    <AccountEmail
      preview="Your SIXM account is ready. Check your beta status and next steps."
      label="Email verified"
      title="Welcome"
      accent="to SIXM"
      footer={
        <>
          Your account is ready.{" "}
          <Link style={inlineLink} href={PRODUCTION_ORIGIN + "/account"}>
            Manage email preferences
          </Link>
        </>
      }
    >
      <Heading
        as="h2"
        style={{
          ...copy,
          color: "#f6f7f4",
          fontSize: "20px",
          fontWeight: 600,
          marginBottom: "6px",
        }}
      >
        Beta tester status
      </Heading>
      <Text style={copy}>{status}</Text>
      <EmailAction href={PRODUCTION_ORIGIN + CONFIRMATION_PATH}>View beta status</EmailAction>
      <Text style={{ ...small, textAlign: "center" }}>
        Need an invite?{" "}
        <Link style={inlineLink} href={DISCORD_URL}>
          Join the SIXM Discord
        </Link>
        .
      </Text>
    </AccountEmail>
  );
}
