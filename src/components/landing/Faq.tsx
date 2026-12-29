import { AdminTag } from "@/components/features/AdminTag";
import { useFeature, useFeatures } from "@/components/features/useFeatures";
import { SectionHeading } from "@/components/landing/SectionHeading";

import { DiscordButton, RegistrationButton } from "@/components/landing/Buttons";
import { FEATURES, FEATURE_IDS } from "@/lib/features";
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
    q: "How does the early beta draw work?",
    a: "The draw is only for early beta access. Everyone will get access to the beta later on. To enter, create an account and confirm your email. That gives you one ticket; joining Discord is optional. Each new player who signs up through your personal link, confirms their email and joins the SIXM Discord adds another. There’s no limit. More tickets improve your odds, but an early spot isn’t guaranteed. The team reviews selections before granting access.",
  },
  {
    q: "Where do I find SIXM events?",
    a: "Join the official SIXM Discord for announcements and playtest updates. Joining is optional and not needed to enter the early beta draw.",
  },
  {
    q: "Can I move my FiveM setup to SIXM?",
    a: "The compatibility checker is in internal testing. It flags resources and dependencies that need work. It doesn’t automatically convert a FiveM server.",
  },
  {
    hosting: true,
    q: "Can I host a server?",
    a: "You can register a server and get its license. Running it requires the SIXM development build.",
  },
  {
    q: "Can my community or channel partner with SIXM?",
    a: "Yes. We’re looking for server owners, roleplay communities, developers and content creators. Send your details through the Partnerships page.",
  },
  {
    q: "Is SIXM affiliated with Rockstar Games or FiveM?",
    a: "No. SIXM is an independent project. Rockstar Games, Take-Two Interactive and FiveM do not sponsor or endorse it. All trademarks belong to their respective owners.",
  },
];

export function Faq() {
  const hosting = useFeature("server_hosting");
  const access = useFeatures();
  const closed = FEATURE_IDS.filter((id) => !access[id]).map((id) => FEATURES[id].name);
  const questions = [
    ...faq.filter((item) => !item.hosting || hosting.allowed),
    ...(closed.length
      ? [
          {
            q: "Which parts of SIXM are coming soon?",
            a: `Still coming soon: ${closed.join(", ")}. Each one opens when it’s ready, and we’ll share updates in Discord.`,
          },
        ]
      : []),
  ];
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
          {questions.map((item) => (
              <AccordionItem key={item.q} value={item.q} className="border-border">
                <AccordionTrigger className="py-5 text-left gap-4 text-base font-medium hover:text-primary hover:no-underline">
                  <span>
                    {item.q}
                    {"hosting" in item && item.hosting ? <AdminTag feature="server_hosting" /> : null}
                  </span>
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
            <h2 className="headline text-4xl sm:text-5xl">Enter the early beta draw</h2>
            <p className="mt-3 max-w-xl text-secondary-text">
              Create your account and confirm your email for one ticket. Discord is optional.
              A ticket doesn’t guarantee an early spot, but everyone will get access to the beta later on.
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
