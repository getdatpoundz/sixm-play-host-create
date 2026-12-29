import type { CSSProperties, ReactNode } from 'react'
import { Body, Button, Column, Container, Head, Heading, Html, Img, Link, Preview, Row, Section, Text } from '@react-email/components'
import logo from '@/assets/email-sixm-logo.png.asset.json'

const SITE = 'https://joinsixm.com'

interface ShellProps {
  preview: string
  /** The headline beside the snail is part of the picture, because most email apps cannot load the SIXM fonts. */
  art: { url: string; headline: string }
  action: { label: string; href: string }
  /** Shown under the button. */
  help: ReactNode
  footer: ReactNode
  children: ReactNode
}

/** The dark SIXM card both account emails share. */
export const SixmShell = ({ preview, art, action, help, footer, children }: ShellProps) => (
  <Html lang="en" dir="ltr">
    <Head>
      <meta name="color-scheme" content="dark" />
    </Head>
    <Preview>{preview}</Preview>
    <Body style={styles.body}>
      <Container style={styles.container}>
        <Section style={styles.header}>
          <Row>
            <Column>
              <Img src={new URL(logo.url, SITE).href} width="129" height="22" alt="SIXM" style={styles.logo} />
            </Column>
            <Column align="right">
              <Link href={SITE} style={styles.site}>joinsixm.com</Link>
            </Column>
          </Row>
        </Section>
        <Section style={styles.hero}>
          <Heading style={styles.heading}>
            <Img src={new URL(art.url, SITE).href} width="560" alt={art.headline} style={styles.art} />
          </Heading>
        </Section>
        <Section style={styles.content}>
          {children}
          <Button href={action.href} style={styles.button}>{action.label} ↗</Button>
          <Text style={styles.help}>{help}</Text>
        </Section>
        <Section style={styles.footer}>
          <Text style={styles.small}>{footer}</Text>
        </Section>
      </Container>
    </Body>
  </Html>
)

// Email clients require inline, literal colours and system-font fallbacks.
export const styles = {
  body: { backgroundColor: '#ffffff', margin: '0', padding: '24px 0', fontFamily: 'Barlow, Arial, sans-serif' },
  container: { width: '100%', maxWidth: '562px', margin: '0 auto', border: '1px solid #323535', backgroundColor: '#1b1f1f' },
  header: { backgroundColor: '#0e1111', padding: '20px 32px', borderBottom: '1px solid #323535' },
  logo: { display: 'block', color: '#f6f7f4', fontSize: '20px', fontWeight: '700' },
  site: { color: '#c5cac7', fontSize: '14px', textDecoration: 'none' },
  hero: { backgroundColor: '#0e1111', borderBottom: '1px solid #323535' },
  heading: { margin: '0', color: '#f6f7f4', fontSize: '32px', lineHeight: '1.2' },
  art: { display: 'block', width: '100%', maxWidth: '560px', height: 'auto', color: '#f6f7f4', fontSize: '32px', fontWeight: '700', lineHeight: '1.6', textAlign: 'center' },
  content: { padding: '28px 32px 20px', backgroundColor: '#1b1f1f' },
  title: { fontSize: '20px', fontWeight: '700', lineHeight: '1.3', margin: '0 0 8px', color: '#f6f7f4' },
  text: { fontSize: '16px', lineHeight: '1.6', margin: '0 0 12px', color: '#c5cac7' },
  strong: { color: '#f6f7f4', overflowWrap: 'anywhere' },
  button: { display: 'block', backgroundColor: '#c7f227', color: '#0e1111', fontSize: '16px', fontWeight: '700', lineHeight: '20px', padding: '15px 16px', marginTop: '20px', textAlign: 'center', textDecoration: 'none', borderRadius: '6px' },
  help: { fontSize: '14px', lineHeight: '1.6', margin: '20px 0 8px', color: '#9ea4a0', textAlign: 'center' },
  link: { color: '#f6f7f4', textDecoration: 'underline' },
  footer: { backgroundColor: '#131717', borderTop: '1px solid #323535', padding: '16px 32px' },
  small: { fontSize: '14px', lineHeight: '1.6', color: '#9ea4a0', margin: '0' },
} satisfies Record<string, CSSProperties>
