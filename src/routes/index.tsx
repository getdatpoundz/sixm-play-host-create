import { createFileRoute } from "@tanstack/react-router";

import { AudiencePaths } from "@/components/landing/AudiencePaths";
import { Contribute } from "@/components/landing/Contribute";
import { Faq } from "@/components/landing/Faq";
import { Features } from "@/components/landing/Features";
import { FinalCta } from "@/components/landing/FinalCta";
import { GameModes } from "@/components/landing/GameModes";
import { Hero } from "@/components/landing/Hero";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { LauncherShowcase } from "@/components/landing/LauncherShowcase";
import { Roadmap } from "@/components/landing/Roadmap";
import { ServerOwners } from "@/components/landing/ServerOwners";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { TechnologyStrip } from "@/components/landing/TechnologyStrip";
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
      description:
        "SIXM is an independent multiplayer platform in development for GTA VI (GTA 6), for players, server owners and script creators.",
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

const title = "SIXM — GTA 6 Multiplayer Platform: Roleplay & Custom Servers";
const description =
  "SIXM is an independent GTA 6 (GTA VI) multiplayer platform in development: Free Roam with friends, roleplay servers, FiveM import and free scripts. Register now.";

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
        <TechnologyStrip />
        <HowItWorks />
        <AudiencePaths />
        <LauncherShowcase />
        <GameModes />
        <Features />
        <ServerOwners />
        <Roadmap />
        <Contribute />
        <Faq />
        <FinalCta />
      </main>
      <SiteFooter />
    </div>
  );
}
