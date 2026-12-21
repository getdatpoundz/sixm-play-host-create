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

const title = "SIXM — The next generation of GTA VI multiplayer";
const description =
  "SIXM is an independent multiplayer platform in development for GTA VI. Register now, explore free community scripts and follow the custom-server vision.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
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
