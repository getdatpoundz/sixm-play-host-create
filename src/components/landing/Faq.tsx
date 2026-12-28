import { useAuth } from "@/components/account/AuthProvider";
import { Link } from "@tanstack/react-router";
import { SectionHeading } from "@/components/landing/SectionHeading";

import { DiscordButton, RegistrationButton } from "@/components/landing/Buttons";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faq = [
  {
    q: "What is SIXM?",
    a: "SIXM is an independent GTA 6 (GTA VI) multiplayer platform in development for players and script creators. Free Roam with friends is the first goal, followed by tools for custom communities.",
  },
  {
    q: "Can I download or play SIXM now?",
    a: "Public downloads and public servers are not available yet. The Windows launcher is complete; multiplayer networking is the current focus. You will need your own compatible GTA VI installation. Game files are not included, and final supported versions will be confirmed before release. No release date is promised.",
  },
  {
    q: "What does registration give me today?",
    a: "Create and confirm your SIXM account to use the free script marketplace and get one ticket in the private beta draw. Registration does not unlock immediate gameplay or guarantee beta access.",
  },
  {
    q: "How does the private beta draw work?",
    a: "Every confirmed SIXM account has one ticket, with no invites required. Each new account created through your personal link adds one more ticket once its email and SIXM Discord membership are verified. There is no limit. Winners are picked at random: more tickets improve your chances, but never guarantee a place. The SIXM team makes the final decision on access.",
  },
  {
    adminOnly: true,
    q: "Can I bring my FiveM server to SIXM? (admin)",
    a: "A FiveM import tool is in testing. It reads server.cfg and flags resources and dependencies to review so you can plan adaptations. It does not automatically convert every resource or guarantee compatibility. Keep a backup of your existing setup; detailed steps will follow the public hosting release.",
  },
  {
    adminOnly: true,
    q: "Can I host a server? (admin)",
    a: "You can register a server and get its license. Running it requires the SIXM development build.",
  },
  {
    q: "Can I share scripts?",
    a: "You can submit free scripts on the website today. Scripts and file releases are reviewed before listing; a review is not a security or compatibility guarantee. Paid scripts are planned for later.",
  },
  {
    q: "Is SIXM affiliated with Rockstar Games or FiveM?",
    a: "No. SIXM is an independent project, not affiliated with, endorsed by or sponsored by Rockstar Games, Take-Two Interactive or FiveM. All trademarks belong to their respective owners.",
  },
];

export function Faq() {
  const { isAdmin } = useAuth();
  return (
    <section id="faq" aria-labelledby="faq-title" className="bg-surface">
      <div className="site-width grid items-start gap-10 py-16 sm:py-20 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-20">
        <div>
          <SectionHeading eyebrow="Support" id="faq-title" title="Frequently asked questions">
            Have another question? Ask the team on Discord.
          </SectionHeading>
          <DiscordButton size="sm" className="mt-5" />
        </div>
        <Accordion type="single" collapsible className="border-t border-border">
          {faq
            .filter((item) => !item.adminOnly || isAdmin)
            .map((item) => (
              <AccordionItem key={item.q} value={item.q} className="border-border">
                <AccordionTrigger className="py-5 text-left gap-4 text-base font-medium hover:text-primary hover:no-underline">
                  {item.q}
                </AccordionTrigger>
                <AccordionContent className="text-base text-muted-foreground">
                  {item.a}
                </AccordionContent>
              </AccordionItem>
            ))}
        </Accordion>
      </div>
      <div id="contribute" className="border-t border-border bg-card">
        <div className="site-width flex flex-wrap items-center justify-between gap-6 py-12 sm:py-16">
          <div>
            <h2 className="headline text-4xl sm:text-5xl">Enter the private beta draw</h2>
            <p className="mt-3 max-w-xl text-secondary-text">
              Confirm your account for one ticket. Registration doesn’t guarantee access or unlock
              gameplay.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <RegistrationButton />
            <Link to="/tester" className="py-2 text-sm font-medium hover:text-primary">
              Beta details
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
