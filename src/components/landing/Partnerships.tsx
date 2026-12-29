import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

import { SectionHeading } from "@/components/landing/SectionHeading";
import { primaryButton } from "@/components/marketplace/styles";
import { PARTNER_TYPES, PARTNER_TYPE_IDS } from "@/lib/partners";

export function Partnerships() {
  return (
    <section id="partnerships" aria-labelledby="partnerships-title">
      <div className="site-width grid items-start gap-10 py-16 sm:py-20 md:grid-cols-2 md:gap-16">
        <div>
          <SectionHeading id="partnerships-title" eyebrow="Partnerships" title="Build SIXM with us">
            We’re looking for people who run communities, write code or tell the story of GTA VI multiplayer.
          </SectionHeading>
          <Link to="/partners" className={`${primaryButton} mt-7 min-h-12 text-base`}>
            Become a partner <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <ul className="divide-y divide-border border-y border-border">
          {PARTNER_TYPE_IDS.map((id) => (
            <li key={id}>
              <Link
                to="/partners"
                search={{ type: id }}
                className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-5 py-5 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span>
                  <span className="block text-xl font-semibold group-hover:text-primary">{PARTNER_TYPES[id].label}</span>
                  <span className="mt-1 block text-secondary-text">{PARTNER_TYPES[id].text}</span>
                </span>
                <ArrowUpRight className="size-5 text-muted-foreground group-hover:text-primary" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
