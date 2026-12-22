import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faq = [
  { q: "What is SIXM?", a: "SIXM is an independent GTA 6 (GTA VI) multiplayer platform in development for players, server owners and script creators. Free Roam with friends is the first goal, followed by tools for custom communities." },
  { q: "Can I download or play SIXM now?", a: "Public downloads and public servers are not available yet. The Windows launcher is complete; multiplayer networking is the current focus. You will need your own compatible GTA VI installation. Game files are not included, and final supported versions will be confirmed before release. No release date is promised." },
  { q: "What does registration give me today?", a: "Create and confirm your SIXM account to use the free script marketplace and be one of the first to get early access when public servers and downloads open. Registration does not unlock immediate gameplay or tester access; private tester access requires admin approval." },
  { q: "Can I bring my FiveM server to SIXM?", a: "A FiveM import tool is in testing. It reads server.cfg and flags resources and dependencies to review so you can plan adaptations. It does not automatically convert every resource or guarantee compatibility. Keep a backup of your existing setup; detailed steps will follow the public hosting release." },
  { q: "Can I host a server or share scripts?", a: "Own-server hosting is planned for after public servers and launcher downloads. You can submit free scripts on the website today. Scripts and file releases are reviewed before listing; a review is not a security or compatibility guarantee. Paid scripts are planned for later." },
  { q: "Is SIXM affiliated with Rockstar Games or FiveM?", a: "No. SIXM is an independent project, not affiliated with, endorsed by or sponsored by Rockstar Games, Take-Two Interactive or FiveM. All trademarks belong to their respective owners." },
];

export function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="border-t border-border">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:py-20 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-20">
        <div>
          <p className="eyebrow text-primary">FAQ</p>
          <h2 id="faq-title" className="display mt-4 text-5xl sm:text-6xl">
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
