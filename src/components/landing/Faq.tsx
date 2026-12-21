import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faq = [
  {
    q: "Can I download SIXM now?",
    a: "Not right now. Launcher downloads are temporarily unavailable. You can create your SIXM account now and follow development on Discord. No release date has been announced.",
  },
  {
    q: "Can I register before the launcher is available?",
    a: "Yes. Create an account with your email and password, then confirm your email. Registration does not unlock a launcher download or immediate gameplay.",
  },
  {
    q: "What is SIXM?",
    a: "SIXM is an independent multiplayer platform under development for GTA VI, designed for players, server owners and developers. Account registration is open; launcher downloads are coming soon.",
  },
  {
    q: "Is SIXM affiliated with Rockstar Games?",
    a: "No. SIXM is an independent project and is not affiliated with, endorsed by or sponsored by Rockstar Games or Take-Two Interactive. All trademarks belong to their respective owners.",
  },
  {
    q: "Do I need my own copy of GTA VI?",
    a: "Yes. You need a compatible GTA VI installation. GTA VI game files are not included with SIXM. The current Alpha requires GTA VI version 1.0.2.1.",
  },
  {
    q: "What does the Alpha support?",
    a: "Alpha capabilities include separate game setup, private rooms with invitation codes, local test servers and FiveM configuration analysis. Downloads are currently unavailable, so these are not actions new visitors can try today.",
  },
  {
    q: "Are public servers available?",
    a: "Not yet. Public community servers are planned. The server browser in the Alpha shows test environments only.",
  },
  {
    q: "Why does Windows warn me about the launcher?",
    a: "The current Alpha is experimental and unsigned, so Windows may show a warning. Keep Windows security protections enabled and stop if a component is blocked.",
  },
  {
    q: "Will my FiveM resources work?",
    a: "Not automatically. The launcher can analyze an existing FiveM configuration and show which resources require adaptation.",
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
