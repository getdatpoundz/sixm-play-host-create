import { createFileRoute } from "@tanstack/react-router";

import { DiscordButton } from "@/components/landing/Buttons";
import { SectionHeading } from "@/components/landing/SectionHeading";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { PartnerForm } from "@/components/partners/PartnerForm";
import { PARTNER_TYPES, PARTNER_TYPE_IDS, isPartnerType, type PartnerType } from "@/lib/partners";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/partners")({
  staticData: { sitemap: true },
  validateSearch: (search: Record<string, unknown>): { type?: PartnerType } =>
    isPartnerType(search["type"]) ? { type: search["type"] } : {},
  head: () =>
    pageHead({
      title: "Partner with SIXM — GTA VI Multiplayer Partnerships",
      description:
        "Partner with SIXM as a GTA VI server owner, roleplay community, developer or content creator. Tell us about your project.",
      path: "/partners",
    }),
  component: PartnersPage,
});

function PartnersPage() {
  const { type } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <div className="flex min-h-svh flex-col bg-background">
      <SiteHeader />
      <main className="site-width grid flex-1 items-start gap-10 pt-28 pb-20 lg:grid-cols-2 lg:gap-16">
        <div>
          <SectionHeading as="h1" id="partners-title" eyebrow="Partnerships" title="Partner with SIXM">
            SIXM is an independent GTA VI multiplayer platform in development. Tell us who you are and what you’d like to build with us.
          </SectionHeading>
          <dl className="mt-10 divide-y divide-border border-y border-border">
            {PARTNER_TYPE_IDS.map((id) => (
              <div key={id} className="py-4">
                <dt className="text-lg font-semibold">{PARTNER_TYPES[id].label}</dt>
                <dd className="mt-1 text-secondary-text">{PARTNER_TYPES[id].text}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-8 text-secondary-text">Want to talk with the community first?</p>
          <DiscordButton size="sm" className="mt-3" />
        </div>
        <PartnerForm
          kind={type ?? null}
          onKind={(next) => void navigate({ to: ".", search: { type: next }, replace: true, resetScroll: false })}
        />
      </main>
      <SiteFooter />
    </div>
  );
}
