import type { CSSProperties } from "react";

// Mail clients without web fonts, images or media queries still get the text and action.
export const font = "Barlow, Arial, Helvetica, sans-serif";
export const lime = "#c7f227";
export const white = "#f6f7f4";
export const border = "1px solid #2b302e";
export const gutter = { padding: "0 32px" };
export const emailStyles = `
  @font-face {
    font-family: 'Big Shoulders Display';
    font-style: normal;
    font-weight: 600;
    size-adjust: 118%;
    src: url('https://fonts.gstatic.com/s/bigshouldersdisplay/v24/fC1MPZJEZG-e9gHhdI4-NBbfd2ys3SjJCx12wPgf9g-_3F0YdVE8FFkwSA.woff2') format('woff2');
  }
  @font-face {
    font-family: 'Barlow';
    font-style: normal;
    font-weight: 400;
    src: url('https://fonts.gstatic.com/s/barlow/v13/7cHpv4kjgoGqM7E_DMs5.woff2') format('woff2');
  }
  @font-face {
    font-family: 'Barlow';
    font-style: normal;
    font-weight: 600;
    src: url('https://fonts.gstatic.com/s/barlow/v13/7cHqv4kjgoGqM7E30-8s51os.woff2') format('woff2');
  }
  @media only screen and (min-width: 561px) {
    .account-title { font-size: 46px !important; }
  }
  @media only screen and (max-width: 560px) {
    .account-frame { padding: 12px 8px !important; }
    .account-pad { padding-left: 20px !important; padding-right: 20px !important; }
    .account-title { font-size: 31px !important; }
    .account-hero { padding: 12px 0 12px 20px !important; }
    .account-logo { width: 112px !important; height: auto !important; }
  }
  @media only screen and (max-width: 385px) {
    .account-title { font-size: 26px !important; }
  }
`;

export const copy = {
  fontFamily: font,
  fontSize: "17px",
  lineHeight: "25px",
  color: "#c5cac7",
  margin: 0,
};
export const small = { ...copy, color: "#adb4b0", fontSize: "14px", lineHeight: "21px" };
export const inlineLink = {
  color: white,
  textDecoration: "underline",
  textUnderlineOffset: "3px",
} satisfies CSSProperties;
