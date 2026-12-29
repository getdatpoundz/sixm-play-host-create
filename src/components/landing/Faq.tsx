import { useAuth } from "@/components/account/AuthProvider";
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
    a: "SIXM is an independent multiplayer platform for GTA VI. Our goal for the beta is an official SIXM community server where everyone can test together.",
  },
  {
    q: "Can I play SIXM now?",
    a: "Public downloads and servers are still closed. We have the multiplayer foundation in place and we’re improving how players and the world stay in sync. Testing is currently limited to approved accounts. You’ll need your own compatible GTA VI installation.",
  },
  {
    q: "How does the private beta draw work?",
    a: "Confirm your email for one ticket. Each new player who signs up through your personal link, confirms their email and verifies their SIXM Discord membership adds another ticket. There’s no limit. More tickets improve your odds, but a place isn’t guaranteed. The team reviews selections before granting access.",
  },
  {
    q: "Where do I find SIXM events?",
    a: "Join the official SIXM Discord for announcements and playtest updates. Joining the server is optional for your own beta entry.",
  },
  {
    q: "Can I move my FiveM setup to SIXM?",
    a: "The compatibility checker is in internal testing. It flags resources and dependencies that need work. It doesn’t automatically convert a FiveM server.",
  },
  {
    adminOnly: true,
    q: "Can I host a server? (admin)",
    a: "You can register a server and get its license. Running it requires the SIXM development build.",
  },
  {
    q: "When will the documentation, marketplace and server list open?",
    a: "All three are coming soon. We’re focusing on beta testing first and will share updates in Discord.",
  },
  {
    q: "Is SIXM affiliated with Rockstar Games or FiveM?",
    a: "No. SIXM is an independent project. Rockstar Games, Take-Two Interactive and FiveM do not sponsor or endorse it. All trademarks belong to their respective owners.",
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
            <DiscordButton />
          </div>
        </div>
      </div>
    </section>
  );
}
