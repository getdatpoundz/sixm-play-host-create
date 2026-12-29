import { Link, Text } from "@react-email/components";

import { AccountEmail, EmailAction } from "./account-email";
import { copy, inlineLink, small } from "./account-email.styles";

interface SignupEmailProps {
  siteName: string;
  siteUrl: string;
  recipient: string;
  confirmationUrl: string;
}

export function SignupEmail({ siteName, siteUrl, recipient, confirmationUrl }: SignupEmailProps) {
  return (
    <AccountEmail
      siteName={siteName}
      siteUrl={siteUrl}
      preview="Verify your email to finish setting up your SIXM account."
      label="Account setup"
      title="Verify"
      accent="your email"
      footer="Didn’t sign up? Ignore this email and keep the link private."
    >
      <Text style={copy}>
        Confirm{" "}
        <strong
          style={{
            color: "#f6f7f4",
            fontWeight: 600,
            overflowWrap: "anywhere",
            wordBreak: "break-all",
          }}
        >
          {recipient}
        </strong>{" "}
        to finish setting up your SIXM account.
      </Text>
      <EmailAction href={confirmationUrl}>Verify email address</EmailAction>
      <Text style={{ ...small, textAlign: "center" }}>
        Button not working? Copy the{" "}
        <Link style={inlineLink} href={confirmationUrl}>
          verification link
        </Link>
        .
      </Text>
    </AccountEmail>
  );
}

export default SignupEmail;
