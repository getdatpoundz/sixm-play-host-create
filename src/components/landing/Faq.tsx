import { Link } from "@tanstack/react-router";
import symbol from "@/assets/sixm-symbol-v2.png.asset.json";

import { DiscordButton, RegistrationButton } from "@/components/landing/Buttons";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faq = [
  { q: "What is SIXM?", a: "SIXM is an independent GTA 6 (GTA VI) multiplayer platform in development for players, server owners and script creators. Free Roam with friends is the first goal, followed by tools for custom communities." },
  { q: "Can I download or play SIXM now?", a: "Public downloads and public servers are not available yet. The Windows launcher is complete; multiplayer networking is the current focus. You will need your own compatible GTA VI installation. Game files are not included, and final supported versions will be confirmed before release. No release date is promised." },
  { q: "What does registration give me today?", a: "Create and confirm your SIXM account to use the free script marketplace and get one ticket in the private beta draw. Registration does not unlock immediate gameplay or guarantee beta access." },
  { q: "How does the private beta draw work?", a: "Every confirmed SIXM account has one ticket, with no invites required. Each new account created through your personal link adds one more ticket once its email and SIXM Discord membership are verified. There is no limit. Winners are picked at random: more tickets improve your chances, but never guarantee a place. The SIXM team makes the final decision on access." },
  { q: "Can I bring my FiveM server to SIXM?", a: "A FiveM import tool is in testing. It reads server.cfg and flags resources and dependencies to review so you can plan adaptations. It does not automatically convert every resource or guarantee compatibility. Keep a backup of your existing setup; detailed steps will follow the public hosting release." },
  { q: "Can I host a server or share scripts?", a: "Own-server hosting is planned for after public servers and launcher downloads. You can submit free scripts on the website today. Scripts and file releases are reviewed before listing; a review is not a security or compatibility guarantee. Paid scripts are planned for later." },
  { q: "Is SIXM affiliated with Rockstar Games or FiveM?", a: "No. SIXM is an independent project, not affiliated with, endorsed by or sponsored by Rockstar Games, Take-Two Interactive or FiveM. All trademarks belong to their respective owners." },
];

export function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="bg-surface">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:py-24 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-20">
        <div className="reveal">
          <p className="eyebrow text-primary">FAQ</p>
          <h2 id="faq-title" className="display mt-4 text-4xl sm:text-6xl">
            Questions, answered.
          </h2>
          <p className="mt-5 max-w-sm text-muted-foreground">Something else on your mind? Ask in Discord.</p>
          <DiscordButton size="sm" className="mt-5" />
          <div
            aria-hidden="true"
            data-testid="faq-symbol"
            className="pointer-events-none mt-10 h-48 w-full max-w-sm bg-primary sm:h-64 lg:mt-12 lg:h-80"
            style={{ maskImage: `url(${symbol.url})`, maskSize: "contain", maskRepeat: "no-repeat", maskPosition: "left center" }}
          />
        </div>
        <Accordion type="single" collapsible className="grid gap-2">
          {faq.map((item) => (
            <AccordionItem key={item.q} value={item.q} className="border border-border bg-card px-5">
              <AccordionTrigger className="py-5 text-left text-lg font-semibold hover:text-primary hover:no-underline">
                {item.q}
              </AccordionTrigger>
              <AccordionContent className="text-base text-muted-foreground">
                {item.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
      <div id="contribute" className="bg-primary text-primary-foreground">
        <div className="mx-auto grid max-w-7xl gap-7 px-5 py-12 sm:py-16 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
          <div>
            <p className="eyebrow text-xs">Early access</p>
            <h2 className="display mt-3 text-8xl leading-none sm:text-[10rem] lg:text-[12rem]">SIXM</h2>
            <p className="display mt-3 text-2xl sm:text-3xl">Be one of the first in.</p>
            <p className="mt-3 max-w-xl text-primary-foreground/85">Your confirmed account gets one ticket in the private beta draw. Registration does not unlock immediate gameplay or guarantee beta access.</p>
          </div>
          <div className="flex flex-col items-start gap-4">
            <RegistrationButton tone="inverse" />
            <Link to="/tester" className="eyebrow text-xs underline underline-offset-4 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-primary-foreground">Beta access</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
