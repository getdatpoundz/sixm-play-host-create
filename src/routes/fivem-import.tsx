import { Link, createFileRoute } from "@tanstack/react-router";

import { ImportTool } from "@/components/importer/ImportTool";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/fivem-import")({
  staticData: { sitemap: true },
  head: () => pageHead({
    title: "FiveM to SIXM Import Check — Plan Your GTA 6 Server Move",
    description: "Check a FiveM server before moving to SIXM for GTA 6 (GTA VI): a private in-browser report on server.cfg, resources, dependencies and protected files. Conversion is planned, not available.",
    path: "/fivem-import",
  }),
  component: FivemImportPage,
});

function FivemImportPage() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-5 pb-20 pt-28 sm:pb-24 sm:pt-32">
        <p className="eyebrow text-primary">SIXM / FiveM import</p>
        <h1 className="display mt-4 text-5xl sm:text-7xl">See what your FiveM server <span className="text-primary">needs for SIXM.</span></h1>
        <p className="mt-6 max-w-2xl text-lg text-foreground/85">
          An honest report on your existing setup: what you can bring today, what needs rewriting and what SIXM cannot load yet.
          It does not convert, run or deploy FiveM resources. <Link to="/docs" hash="fivem-import" className="text-primary hover:text-foreground">Read the guide</Link>.
        </p>
        <div className="mt-10"><ImportTool /></div>
      </main>
      <SiteFooter />
    </div>
  );
}
