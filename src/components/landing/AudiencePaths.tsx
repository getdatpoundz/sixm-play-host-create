import { ArrowUpRight, Code2, Gamepad2, Server } from "lucide-react";

const paths = [
  {
    icon: Gamepad2,
    number: "01",
    title: "Spela",
    headline: "Hitta din nästa värld.",
    text: "Upptäck rollspelsservrar, spara dina favoriter och anslut med samma konto.",
    href: "#spela",
    action: "Börja spela",
  },
  {
    icon: Server,
    number: "02",
    title: "Hosta",
    headline: "Bygg din egen community.",
    text: "Starta lokalt med vännerna eller kör din server online när communityn växer.",
    href: "#hosta",
    action: "Starta en server",
  },
  {
    icon: Code2,
    number: "03",
    title: "Skapa",
    headline: "Ge världen dina regler.",
    text: "Bygg resurser med bekanta verktyg och forma allt från jobb till hela ekonomier.",
    href: "#skapa",
    action: "Utforska skriptningen",
  },
];

export function AudiencePaths() {
  return (
    <section aria-labelledby="valj-din-vag" className="mx-auto max-w-6xl px-5 py-24 sm:py-32">
      <div className="mb-10 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:items-end">
        <div>
          <p className="eyebrow text-primary">En plattform · Tre vägar</p>
          <h2 id="valj-din-vag" className="display mt-4 max-w-2xl text-5xl sm:text-6xl">
            Välj hur du vill vara med.
          </h2>
        </div>
        <p className="max-w-md text-lg text-muted-foreground lg:justify-self-end">
          Från första inloggningen till en server fylld av eget innehåll – allt hör till samma
          plattform.
        </p>
      </div>

      <div className="grid gap-px border border-border bg-border lg:grid-cols-3">
        {paths.map((path) => (
          <a
            key={path.href}
            href={path.href}
            className="group relative flex min-h-80 flex-col bg-background p-7 transition-colors hover:bg-card focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            <div className="flex items-start justify-between">
              <span className="inline-flex h-12 w-12 items-center justify-center border border-border text-primary transition-colors group-hover:border-primary">
                <path.icon className="h-6 w-6" aria-hidden="true" />
              </span>
              <span className="display text-3xl text-muted-foreground/45">{path.number}</span>
            </div>
            <p className="eyebrow mt-8 text-primary">{path.title}</p>
            <h3 className="display mt-2 text-3xl">{path.headline}</h3>
            <p className="mt-3 text-muted-foreground">{path.text}</p>
            <span className="eyebrow mt-auto flex items-center justify-between gap-4 border-t border-border pt-5 text-sm">
              {path.action}
              <ArrowUpRight
                className="h-5 w-5 shrink-0 text-primary transition-transform group-hover:-translate-y-1 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}
