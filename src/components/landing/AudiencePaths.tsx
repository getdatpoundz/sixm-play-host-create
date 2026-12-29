import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

import { RegistrationButton } from "@/components/landing/Buttons";
import { SectionHeading } from "@/components/landing/SectionHeading";

const steps = [
  ["Create your SIXM account", "Use an email you can check. We’ll send you a confirmation link."],
  [
    "Confirm your email",
    "That gives you one ticket in the draw. You don’t need an invite or a Discord account to enter.",
  ],
  [
    "Check your beta access",
    "Sign in to see your tickets and selection status. The team reviews each selection before granting access.",
  ],
] as const;

export function AudiencePaths() {
  return (
    <section id="beta" aria-labelledby="beta-title" className="border-t border-border">
      <div className="site-width grid items-start gap-10 py-16 md:grid-cols-2 md:gap-16 sm:py-20">
        <div>
          <SectionHeading id="beta-title" eyebrow="Beta draw" title="How to enter the beta">
            A confirmed account puts you in the draw. Places are limited, so signing up doesn’t
            guarantee access.
          </SectionHeading>
          <div className="mt-7 flex flex-wrap items-center gap-5">
            <RegistrationButton />
            <Link
              to="/tester"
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
