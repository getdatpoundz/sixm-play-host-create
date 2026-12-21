import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";

import { AudiencePaths } from "@/components/landing/AudiencePaths";
import { Contribute } from "@/components/landing/Contribute";
import { Faq } from "@/components/landing/Faq";
import { Features } from "@/components/landing/Features";
import { Hero } from "@/components/landing/Hero";
import { LauncherShowcase } from "@/components/landing/LauncherShowcase";
import { MarketplaceSpotlight, marketplaceSpotlightOptions } from "@/components/landing/MarketplaceSpotlight";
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
  loader: ({ context }) => context.queryClient.ensureQueryData(marketplaceSpotlightOptions),
  head: () => ({
    ...pageHead({ title, description, path: "/", card: "summary_large_image" }),
    scripts: [{ type: "application/ld+json", children: JSON.stringify(structuredData) }],
  }),
  errorComponent: HomeError,
  notFoundComponent: HomeNotFound,
  component: Index,
});

function Index() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main id="top">
        <Hero />
        <TechnologyStrip />
        <Features />
        <LauncherShowcase />
        <MarketplaceSpotlight />
        <AudiencePaths />
        <Contribute />
        <Faq />
      </main>
      <SiteFooter />
    </div>
  );
}

function HomeError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col items-start justify-center px-5 py-24">
      <p className="eyebrow text-primary">SIXM</p>
      <h1 className="display mt-4 text-6xl">The page could not load.</h1>
      <p className="mt-5 text-lg text-muted-foreground">Something went wrong while loading the latest marketplace scripts.</p>
      <button
        type="button"
        className="eyebrow mt-8 bg-primary px-6 py-3.5 text-primary-foreground"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        Try again
      </button>
    </main>
  );
}

function HomeNotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col items-start justify-center px-5 py-24">
      <p className="eyebrow text-primary">SIXM</p>
      <h1 className="display mt-4 text-6xl">Page not found.</h1>
      <Link to="/" className="eyebrow mt-8 border border-foreground/40 px-6 py-3.5 hover:border-primary hover:text-primary">Back to SIXM</Link>
    </main>
  );
}
