import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faq = [
  {
    q: "What is SIXM?",
    a: "SIXM is an independent multiplayer platform under development for GTA VI, designed for players, server owners and developers. It is currently in Public Alpha.",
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
    q: "What can I do in the Alpha today?",
    a: "You can install the launcher, let it set up a separate game profile, create a private room or join a friend with an invitation code, run local test servers and analyze an existing FiveM configuration.",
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
