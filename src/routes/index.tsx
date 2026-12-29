import { createFileRoute } from "@tanstack/react-router";

import { AudiencePaths } from "@/components/landing/AudiencePaths";
import { CommunityBlock } from "@/components/landing/CommunityBlock";
import { Faq } from "@/components/landing/Faq";
import { FinalCta } from "@/components/landing/FinalCta";
import { Hero } from "@/components/landing/Hero";
import { LauncherShowcase } from "@/components/landing/LauncherShowcase";
import { Partnerships } from "@/components/landing/Partnerships";
import { ServerOwners } from "@/components/landing/ServerOwners";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { SITE_URL, pageHead } from "@/lib/seo";
import { DISCORD_URL } from "@/lib/site";

// Facts only: who SIXM is and where to find it.
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "SIXM",
      alternateName: ["Six M", "SIXM Multiplayer"],
      url: `${SITE_URL}/`,
      logo: `${SITE_URL}/favicon.png`,
      description: "SIXM is an independent GTA VI multiplayer platform in development.",
      sameAs: [DISCORD_URL],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: "SIXM",
      alternateName: "Six M",
      url: `${SITE_URL}/`,
      inLanguage: "en",
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
  ],
};

const title = "SIXM — GTA VI Multiplayer Beta Signups";
const description =
  "Sign up for the SIXM GTA VI multiplayer early beta draw, join us on Discord or partner with us as a server owner, developer or creator.";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({
    ...pageHead({ title, description, path: "/", card: "summary_large_image" }),
    scripts: [{ type: "application/ld+json", children: JSON.stringify(structuredData) }],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main id="top">
        <Hero />
        <AudiencePaths />
        <CommunityBlock id="community" />
        <Partnerships />
        <ServerOwners />
        <LauncherShowcase />
        <FinalCta />
        <Faq />
      </main>
      <SiteFooter />
    </div>
  );
}
