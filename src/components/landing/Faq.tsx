import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faq = [
  {
    q: "Can I download SIXM now?",
    a: "Not right now. The launcher is complete, but public downloads will open alongside public servers after multiplayer synchronization is ready. Register now and follow progress on Discord. No release date has been announced.",
  },
  {
    q: "Can I register before the launcher is available?",
    a: "Yes. Create an account with your email and password, then confirm your email. Registration does not unlock a launcher download or immediate gameplay.",
  },
  {
    q: "What is SIXM?",
    a: "SIXM is an independent GTA 6 (GTA VI) multiplayer platform under development, designed for players, server owners and developers. The goals are Free Roam with friends, custom roleplay servers and community scripts in one launcher. Account registration is open; launcher downloads are coming soon.",
  },
  {
    q: "Is SIXM like FiveM for GTA 6?",
    a: "SIXM aims to bring custom multiplayer servers, scripts and one launcher to GTA VI, the kind of community multiplayer FiveM players know from GTA V. SIXM is an independent project and is not affiliated with FiveM. A FiveM import tool is in testing to help server owners adapt existing setups.",
  },
  {
    q: "Is SIXM affiliated with Rockstar Games?",
    a: "No. SIXM is an independent project and is not affiliated with, endorsed by or sponsored by Rockstar Games or Take-Two Interactive. All trademarks belong to their respective owners.",
  },
  {
    q: "Do I need my own copy of GTA VI?",
    a: "Yes. You need a compatible GTA VI installation. GTA VI game files are not included with SIXM. Supported versions and final requirements will be confirmed before launcher downloads return.",
  },
  {
    q: "Does the concept trailer show available gameplay?",
    a: "No. It presents the vision: playing together, custom servers, FiveM adaptation, a script marketplace and one launcher. Account registration and the free script marketplace are available on the website; the trailer is not proof of playable multiplayer.",
  },
  {
    q: "Are public servers available?",
    a: "Not yet. Current development focuses on synchronizing player movement and shared gameplay between clients and hosted servers. Public Free Roam servers and launcher downloads come next. Two or three public servers remain a target, not a live count.",
  },
  {
    q: "Can I share or sell scripts?",
    a: "You can submit free scripts now with your SIXM account. New scripts and file releases are reviewed before listing. Paid scripts are planned for a later stage. Check each listing for installation instructions and compatibility; a review is not a security or compatibility guarantee.",
  },
  {
    q: "Will my FiveM resources work?",
    a: "Not automatically. A FiveM import tool is in testing: it reads server.cfg and flags dependencies and resources to review. Owners will get clear steps for what needs adapting; automatic conversion is not promised.",
  },
];

export function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="border-t border-border">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-24 sm:py-32 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-20">
        <div>
          <p className="eyebrow text-primary">FAQ</p>
          <h2 id="faq-title" className="display mt-4 text-5xl sm:text-6xl lg:text-7xl">
            Questions, answered.
          </h2>
        </div>
        <Accordion type="single" collapsible className="border-t border-border">
          {faq.map((item) => (
            <AccordionItem key={item.q} value={item.q}>
              <AccordionTrigger className="py-5 text-left text-lg font-semibold">
                {item.q}
              </AccordionTrigger>
              <AccordionContent className="text-base text-muted-foreground">
                {item.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
