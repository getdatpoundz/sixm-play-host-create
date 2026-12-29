import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

import { RegistrationButton } from "@/components/landing/Buttons";
import { SectionHeading } from "@/components/landing/SectionHeading";

const steps = [
  ["Create your SIXM account", "Choose a display name and use an email you can check."],
  [
    "Confirm your email",
    "Open the link we send you. Then you have one ticket in the early beta draw.",
  ],
  [
    "Join the community (optional)",
    "Connect or join Discord for news and events, and invite friends for more tickets. Your ticket is yours either way.",
  ],
] as const;

export function AudiencePaths() {
  return (
    <section id="beta" aria-labelledby="beta-title">
      <div className="site-width grid items-start gap-10 py-16 md:grid-cols-2 md:gap-16 sm:py-20">
        <div>
          <SectionHeading id="beta-title" eyebrow="Early beta access" title="How to enter the beta">
            The draw is for early beta access — everyone will get access to the beta later on. Early
            spots are limited, so signing up doesn’t guarantee an early spot.
          </SectionHeading>
          <div className="mt-7 flex flex-wrap items-center gap-5">
            <RegistrationButton />
            <Link
              to="/account"
              className="inline-flex items-center gap-2 py-2 text-sm font-medium hover:text-primary"
            >
              Draw details <ArrowUpRight aria-hidden="true" />
            </Link>
          </div>
        </div>
        <ol className="divide-y divide-border border-y border-border">
          {steps.map(([title, detail], i) => (
            <li key={title} className="grid grid-cols-[auto_1fr] items-baseline gap-5 py-5">
              <span className="text-sm text-muted-foreground" aria-hidden="true">
                0{i + 1}
              </span>
              <div>
                <h3 className="text-xl font-semibold">{title}</h3>
                <p className="mt-2 leading-relaxed text-secondary-text">{detail}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
