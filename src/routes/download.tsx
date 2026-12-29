import { createFileRoute } from "@tanstack/react-router";

import { AdminTag } from "@/components/features/AdminTag";
import { FeatureGate } from "@/components/features/FeatureGate";
import { DownloadButton } from "@/components/landing/Buttons";
import { SectionHeading } from "@/components/landing/SectionHeading";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { featureHead } from "@/lib/features";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/download")({
  staticData: { sitemap: true },
  head: ({ match }) =>
    featureHead(
      "public_download",
      match.context.features.public_download,
      pageHead({
        title: "Download the SIXM Launcher for Windows",
        description: "Download the SIXM GTA VI multiplayer launcher for Windows.",
        path: "/download",
      }),
    ),
  component: () => (
    <FeatureGate feature="public_download">
      <DownloadPage />
    </FeatureGate>
  ),
});

function DownloadPage() {
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <SiteHeader />
      <main className="site-width flex-1 pt-28 pb-20">
        <SectionHeading
          as="h1"
          eyebrow="Windows launcher"
          title={
            <>
              Download SIXM
              <AdminTag feature="public_download" />
            </>
          }
        >
          No public launcher file has been chosen yet. Admins and approved testers use the private beta build.
        </SectionHeading>
        <DownloadButton className="mt-8" />
      </main>
      <SiteFooter />
    </div>
  );
}
