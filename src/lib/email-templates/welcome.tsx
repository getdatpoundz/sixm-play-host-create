import { Heading, Link, Text } from '@react-email/components'
import art from '@/assets/email-welcome-snail.png.asset.json'
import { DISCORD_URL } from '@/lib/site'
import type { TemplateEntry } from './registry'
import { SixmShell, styles } from './sixm-shell'

const ACCOUNT_URL = 'https://joinsixm.com/account'

const WelcomeEmail = () => (
  <SixmShell
    preview="Your email is verified and you’re in the early beta draw."
    art={{ url: art.url, headline: 'Welcome to SIXM' }}
    action={{ label: 'View beta status', href: ACCOUNT_URL }}
    help={
      <>
        Already in our Discord? <Link href={ACCOUNT_URL} style={styles.link}>Connect it in your account</Link>.
        <br />
        New here? <Link href={DISCORD_URL} style={styles.link}>Join the SIXM Discord</Link>. It’s optional.
      </>
    }
    footer="Your account is ready."
  >
    <Heading as="h2" style={styles.title}>You’re in the early beta draw</Heading>
    <Text style={styles.text}>
      Your email is verified and you have a ticket in the early beta draw. A ticket doesn’t guarantee an early spot, but
      everyone will get access to the beta later on.
    </Text>
  </SixmShell>
)

export const template = {
  component: WelcomeEmail,
  subject: 'Welcome to SIXM',
  displayName: 'Welcome after verification',
  previewData: {},
} satisfies TemplateEntry
