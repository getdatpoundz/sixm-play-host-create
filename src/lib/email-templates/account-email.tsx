import {
  Body,
  Button,
  Column,
  Container,
  Head,
  Heading,
  Html,
  Img,
  Link,
  Preview,
  Row,
  Section,
  Text,
} from "@react-email/components";
import type { ReactNode } from "react";

import { PRODUCTION_ORIGIN } from "@/lib/account";

import { border, emailStyles, font, gutter, lime, small, white } from "./account-email.styles";

export function EmailAction({ href, children }: { href: string; children: string }) {
  return (
    <Button
      href={href}
      style={{
        display: "block",
        backgroundColor: lime,
        color: "#0e1111",
        borderRadius: "8px",
        fontFamily: font,
        fontSize: "17px",
        fontWeight: 600,
        lineHeight: "22px",
        padding: "15px 0",
        textAlign: "center",
        textDecoration: "none",
        margin: "24px 0 16px",
      }}
    >
      {children}
      <span aria-hidden="true">&nbsp; ↗︎</span>
    </Button>
  );
}

interface AccountEmailProps {
  siteName?: string;
  siteUrl?: string;
  preview: string;
  label: string;
  title: string;
  accent: string;
  children: ReactNode;
  footer: ReactNode;
}

export function AccountEmail({
  siteName = "SIXM",
  siteUrl = PRODUCTION_ORIGIN,
  preview,
  label,
  title,
  accent,
  children,
  footer,
}: AccountEmailProps) {
  return (
    <Html lang="en" dir="ltr">
      <Head>
        <meta name="color-scheme" content="dark" />
        <style>{emailStyles}</style>
      </Head>
      <Preview>{preview}</Preview>
      <Body style={{ backgroundColor: "#0e1111", color: white, fontFamily: font, margin: 0 }}>
        <Section className="account-frame" style={{ padding: "32px 12px" }}>
          <Container
            style={{ width: "100%", maxWidth: "580px", backgroundColor: "#131717", border }}
          >
            <Row style={{ backgroundColor: "#0e1111", borderBottom: border }}>
              <Column className="account-pad" style={{ padding: "20px 0 20px 32px" }}>
                <Img
                  className="account-logo"
                  src={PRODUCTION_ORIGIN + "/email/sixm-lockup.png"}
                  width="130"
                  height="22"
                  alt={siteName}
                  style={{ color: white }}
                />
              </Column>
              <Column className="account-pad" align="right" style={{ paddingRight: "32px" }}>
                <Link href={siteUrl} style={{ ...small, color: "#c5cac7", textDecoration: "none" }}>
                  joinsixm.com
                </Link>
              </Column>
            </Row>
            <Row style={{ tableLayout: "fixed" }}>
              <Column
                className="account-hero"
                style={{ padding: "20px 0 20px 32px", verticalAlign: "middle" }}
              >
                <Text style={{ ...small, color: "#c5cac7", margin: "0 0 12px" }}>
                  <span
                    style={{
                      display: "inline-block",
                      backgroundColor: lime,
                      width: "4px",
                      height: "13px",
                      transform: "skewX(-18deg)",
                      verticalAlign: "-1px",
                      marginRight: "9px",
                    }}
                  />
                  {label}
                </Text>
                <Heading
                  style={{
                    margin: 0,
                    color: white,
                    fontFamily:
                      '"Big Shoulders Display", "Arial Narrow", Impact, Arial, sans-serif',
                    fontWeight: 600,
                    fontSize: "28px",
                    letterSpacing: "-0.02em",
                    lineHeight: "1.19",
                  }}
                  className="account-title"
                >
                  {title}
                  <br />
                  <span style={{ color: lime }}>{accent}</span>
                </Heading>
              </Column>
              <Column width="51%" style={{ verticalAlign: "middle" }}>
                <Img
                  width="294"
                  alt=""
                  src={PRODUCTION_ORIGIN + "/email/sixm-racing-snail.png"}
                  style={{ display: "block", width: "100%", height: "auto" }}
                />
              </Column>
            </Row>
            <Row style={{ backgroundColor: "#1b1f1f", borderTop: border }}>
              <Column
                className="account-pad"
                style={{ ...gutter, paddingTop: "26px", paddingBottom: "26px" }}
              >
                {children}
              </Column>
            </Row>
            <Row style={{ backgroundColor: "#131717", borderTop: border }}>
              <Column
                className="account-pad"
                style={{ ...gutter, paddingTop: "18px", paddingBottom: "18px" }}
              >
                <Text style={small}>{footer}</Text>
              </Column>
            </Row>
          </Container>
        </Section>
      </Body>
    </Html>
  );
}
