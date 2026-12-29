import type { CSSProperties } from 'react'
import { Body, Button, Container, Head, Heading, Hr, Html, Img, Link, Preview, Section, Text } from '@react-email/components'
import logo from '@/assets/sixm-logo.png.asset.json'

interface SignupEmailProps {
  siteName: string
  siteUrl: string
  recipient: string
  confirmationUrl: string
}

export const SignupEmail = ({ siteName, siteUrl, recipient, confirmationUrl }: SignupEmailProps) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>Welcome to SIXM. Verify your email to complete your account setup.</Preview>
    <Body style={styles.body}>
      <Container style={styles.container}>
        <Section style={styles.header}>
          <Img src={new URL(logo.url, 'https://joinsixm.com').href} width="160" alt={siteName} style={{ display: 'block', height: 'auto' }} />
          <Text style={styles.label}>YOUR SIXM ACCOUNT</Text>
          <Heading style={styles.heading}>Welcome to the community.</Heading>
          <Text style={styles.intro}>One account for the SIXM website and Windows launcher.</Text>
        </Section>
        <Section style={styles.content}>
          <Heading as="h2" style={styles.title}>Verify your email</Heading>
          <Text style={styles.text}>Thanks for joining SIXM. Confirm your email address to finish setting up your account.</Text>
          <Text style={styles.recipient}>{recipient}</Text>
          <Button href={confirmationUrl} style={styles.button}>Verify email address</Button>
          <Text style={styles.text}>After verification, we show you how the beta draw works. You can add a profile picture at any time. Your display name is how friends will recognise you in the launcher.</Text>
          <Hr style={styles.rule} />
          <Text style={styles.small}>Button not working? Copy and paste this link into your browser:</Text>
          <Link href={confirmationUrl} style={styles.fallback}>{confirmationUrl}</Link>
          <Section style={styles.notice}>
            <Text style={styles.noticeText}>Didn't create a SIXM account? You can safely ignore this email. Never share your verification link or password.</Text>
          </Section>
        </Section>
        <Section style={styles.footer}>
          <Text style={styles.footerText}>SIXM · Play. Host. Create.</Text>
          <Link href={siteUrl} style={styles.footerLink}>joinsixm.com</Link>
          <Text style={styles.small}>This is an account verification email, not a newsletter. SIXM is under development; verifying your email gives you one ticket in the private beta draw. Connecting Discord is optional. A ticket does not guarantee beta access or open public servers.</Text>
        </Section>
      </Container>
    </Body>
  </Html>
)

export default SignupEmail

// Email clients require inline, literal colours and system-font fallbacks.
const styles = {
  body: { backgroundColor: '#ffffff', margin: '0', fontFamily: 'Barlow, Arial, sans-serif', color: '#e5e7eb' },
  container: { width: '100%', maxWidth: '560px', margin: '32px auto', border: '1px solid #383b40', backgroundColor: '#24262b' },
  header: { backgroundColor: '#1b1d21', padding: '32px 28px', borderTop: '4px solid #c7f227' },
  label: { fontFamily: 'JetBrains Mono, Courier New, monospace', fontSize: '11px', letterSpacing: '2px', color: '#c7f227', margin: '28px 0 12px' },
  heading: { fontFamily: 'Big Shoulders Display, Arial Narrow, Arial, sans-serif', fontSize: '32px', fontWeight: '800', fontStyle: 'italic', lineHeight: '1.15', color: '#ffffff', margin: '0 0 14px' },
  intro: { fontSize: '15px', lineHeight: '1.6', color: '#c5c7cc', margin: '0' },
  content: { padding: '28px', backgroundColor: '#24262b' },
  title: { fontSize: '22px', lineHeight: '1.3', margin: '0 0 16px', color: '#e5e7eb' },
  text: { fontSize: '15px', lineHeight: '1.7', margin: '0 0 18px' },
  recipient: { fontSize: '15px', fontWeight: '600', overflowWrap: 'anywhere', margin: '0 0 24px' },
  button: { backgroundColor: '#c7f227', color: '#172b25', fontSize: '15px', fontWeight: '700', padding: '16px 24px', textDecoration: 'none', borderRadius: '4px', margin: '0 0 24px' },
  rule: { borderColor: '#41444b', margin: '24px 0' },
  small: { fontSize: '12px', lineHeight: '1.7', color: '#b8bbc2', margin: '0 0 10px' },
  fallback: { display: 'block', fontSize: '12px', lineHeight: '1.7', color: '#c7f227', textDecoration: 'underline', wordBreak: 'break-all' },
  notice: { backgroundColor: '#303339', padding: '16px', marginTop: '24px' },
  noticeText: { fontSize: '12px', lineHeight: '1.7', color: '#d0d2d7', margin: '0' },
  footer: { backgroundColor: '#1b1d21', borderTop: '1px solid #383b40', padding: '20px 28px' },
  footerText: { fontSize: '13px', fontWeight: '700', margin: '0 0 6px' },
  footerLink: { display: 'block', color: '#c7f227', fontSize: '12px', marginBottom: '14px', textDecoration: 'underline' },
} satisfies Record<string, CSSProperties>
