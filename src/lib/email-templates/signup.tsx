import { Link, Text } from '@react-email/components'
import art from '@/assets/email-verify-snail.png.asset.json'
import { SixmShell, styles } from './sixm-shell'

interface SignupEmailProps {
  recipient: string
  confirmationUrl: string
}

export const SignupEmail = ({ recipient, confirmationUrl }: SignupEmailProps) => (
  <SixmShell
    preview="Confirm your email to finish setting up your SIXM account."
    art={{ url: art.url, headline: 'Verify your email' }}
    action={{ label: 'Verify email address', href: confirmationUrl }}
    help={<>Button not working? Copy the <Link href={confirmationUrl} style={styles.link}>verification link</Link>.</>}
    footer="Didn’t sign up? Ignore this email and keep the link private."
  >
    <Text style={styles.text}>
      Confirm <strong style={styles.strong}>{recipient}</strong> to finish setting up your SIXM account.
    </Text>
    <Text style={styles.text}>
      Verifying your email enters you in the early beta draw. Everyone will get access to the beta later on.
    </Text>
  </SixmShell>
)

export default SignupEmail
