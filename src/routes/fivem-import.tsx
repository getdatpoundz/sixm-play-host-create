import { Link, createFileRoute } from "@tanstack/react-router";

import { ImportTool } from "@/components/importer/ImportTool";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { RequireAdmin } from "@/components/account/RequireAdmin";

export const Route = createFileRoute("/fivem-import")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "SIXM" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <RequireAdmin>
      <FivemImportPage />
    </RequireAdmin>
  ),
});

function FivemImportPage() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-5xl px-5 pb-20 pt-28 sm:pb-24 sm:pt-32">
        <p className="marker text-sm text-secondary-text">Server tools</p>
        <h1 className="headline mt-3 text-4xl sm:text-6xl">FiveM compatibility check (admin)</h1>
        <p className="mt-4 max-w-2xl text-lg text-secondary-text">
          See which resources need changes before moving to SIXM. This check doesn’t convert, run or
          deploy files.{" "}
          <Link
            to="/docs"
            hash="fivem-import"
            className="underline underline-offset-4 hover:text-primary"
          >
            Read the guide (admin)
          </Link>
        </p>
        <div className="mt-8">
          <ImportTool />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
