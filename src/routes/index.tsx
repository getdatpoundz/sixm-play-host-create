import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Download, Fingerprint, Lock, ShieldCheck } from "lucide-react";

import { HeroBackdrop } from "@/components/landing/HeroBackdrop";
import { LauncherPreview } from "@/components/landing/LauncherPreview";
import { Logo } from "@/components/landing/Logo";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const title = "SIXM – multiplayer-plattformen för rollspelsservrar";
const description =
  "Gå med i rollspelsservrar eller bygg din egen. SIXM samlar launcher, dedikerad server och Lua-skriptning på ett ställe.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const nav = [
  { href: "#spela", label: "Spela" },
  { href: "#hosta", label: "Hosta" },
  { href: "#skapa", label: "Skapa" },
  { href: "#sakerhet", label: "Säkerhet" },
  { href: "#fragor", label: "Frågor" },
];

const security = [
  {
    icon: Lock,
    title: "Krypterat",
    text: "Allt som skickas mellan dig och servern är skyddat på vägen. Ingen kan läsa eller ändra det.",
  },
  {
    icon: ShieldCheck,
    title: "Isolerat",
    text: "En servers skript får styra spelet – aldrig din dator eller dina filer.",
  },
  {
    icon: Fingerprint,
    title: "Identifierat",
    text: "Spelare känns igen på sitt konto, inte på ett namn som vem som helst kan kopiera.",
  },
];

const faq = [
  {
    q: "Vad är SIXM?",
    a: "SIXM är en multiplayer-plattform för rollspelsservrar. Den består av en launcher för spelare, en dedikerad server för ägare och Lua-skriptning för skapare.",
  },
  {
    q: "Är SIXM knutet till någon spelutgivare?",
    a: "Nej. SIXM är ett oberoende projekt och är inte knutet till, stött eller sponsrat av någon spelutgivare. Alla varumärken tillhör sina respektive ägare.",
  },
  {
    q: "Behöver jag en egen kopia av spelet?",
    a: "Ja. Varje spelare behöver sin egen, lagligt köpta kopia av spelet. SIXM delar aldrig ut och ändrar aldrig spelfiler.",
  },
  {
    q: "Kan jag hosta en egen server?",
    a: "Ja. Servern kan köras på din egen dator när du spelar med vänner, eller på en hyrd server när din community ska vara online dygnet runt.",
  },
  {
    q: "Fungerar mina befintliga skript?",
    a: "SIXM följer de konventioner som rollspelsutvecklare redan är vana vid, så befintliga resurser ska gå att anpassa utan att börja om från noll.",
  },
];

const lua = `-- resources/garage/server.lua
RegisterCommand('parkera', function(src)
  local plats = Garage.ledigPlats(src)
  if not plats then
    return Notify(src, 'Garaget är fullt')
  end

  TriggerClientEvent('garage:parkera', src, plats)
  Notify(src, 'Fordonet står på plats ' .. plats)
end, false)`;

function Index() {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-5">
          <a href="#top" aria-label="SIXM">
            <Logo />
          </a>
          <nav className="hidden items-center gap-7 md:flex" aria-label="Huvudmeny">
            {nav.map((n) => (
              <a
                key={n.href}
                href={n.href}
                className="eyebrow text-muted-foreground transition-colors hover:text-foreground"
              >
                {n.label}
              </a>
            ))}
          </nav>
          <a
            href="#spela"
            className="eyebrow shrink-0 border-r-4 border-primary bg-foreground px-4 py-2.5 text-background transition-colors hover:bg-primary hover:text-primary-foreground"
          >
            Kom igång
          </a>
        </div>
      </header>

      <main id="top">
        <section className="relative isolate overflow-hidden">
          <HeroBackdrop />
          <div className="hero-fade absolute inset-0 -z-10" />
          <div className="absolute inset-0 -z-10 bg-background/60 md:hidden" />
          <div className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-linear-to-t from-background to-transparent" />

          <div className="mx-auto max-w-6xl px-5 pb-40 pt-20 sm:pt-28 lg:pb-52">
            <p className="inline-flex items-center gap-3 border border-border bg-background/70 py-1.5 pl-1.5 pr-4 text-sm backdrop-blur-sm">
              <span className="eyebrow bg-primary px-2 py-0.5 text-xs text-primary-foreground">
                Ny
              </span>
              Nästa kapitel efter FiveM
            </p>
            <h1 className="display mt-6 max-w-3xl text-6xl sm:text-7xl lg:text-8xl">
              Multiplayer för <span className="text-primary">rollspelets</span> nästa generation.
            </h1>
            <p className="mt-6 max-w-xl text-lg text-foreground/85 sm:text-xl">
              Gå med i rollspelsservrar eller bygg din egen – med dina skript, dina föremål och
              dina regler.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <button
                type="button"
                disabled
                aria-describedby="launcher-download-status"
                className="eyebrow inline-flex items-center gap-2 bg-primary px-6 py-4 text-base text-primary-foreground disabled:cursor-not-allowed"
              >
                <Download aria-hidden="true" className="h-5 w-5 shrink-0" />
                Ladda ner SIXM Launcher
              </button>
              <a
                href="#spela"
                className="eyebrow inline-flex items-center gap-2 border border-foreground/40 bg-background/40 px-6 py-4 text-base backdrop-blur-sm transition-colors hover:border-foreground"
              >
                Så funkar det <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="#hosta"
                className="eyebrow inline-flex items-center border border-foreground/40 bg-background/40 px-6 py-4 text-base backdrop-blur-sm transition-colors hover:border-foreground"
              >
                Starta en server
              </a>
            </div>
            <p id="launcher-download-status" className="mt-3 text-sm text-muted-foreground">
              Nedladdningen är inte tillgänglig ännu.
            </p>
          </div>
        </section>

        <section className="mx-auto -mt-28 max-w-6xl px-5 lg:-mt-36">
          <LauncherPreview />
        </section>

        <section id="spela" className="mx-auto max-w-6xl px-5 py-24 sm:py-32">
          <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
            <div>
              <p className="eyebrow text-primary">01 — Spela</p>
              <h2 className="display mt-4 text-5xl sm:text-6xl">Spela med dina vänner.</h2>
              <p className="mt-5 max-w-md text-lg text-muted-foreground">
                Klistra in serverns adress. Launchern förbereder spelet och hämtar det servern
                behöver. Dina spelfiler rörs aldrig.
              </p>
            </div>
            <ol className="grid gap-px self-end border border-border bg-border">
              {[
                ["Klistra in adressen", "Eller välj en server i listan."],
                ["Launchern laddar ner", "Bara det just den servern behöver."],
                ["Du är inne", "Samma konto på alla servrar och datorer."],
              ].map(([t, d], i) => (
                <li key={t} className="flex items-baseline gap-5 bg-card px-5 py-5">
                  <span className="display text-3xl text-primary">{i + 1}</span>
                  <div>
                    <p className="font-semibold">{t}</p>
                    <p className="text-sm text-muted-foreground">{d}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="hosta" className="relative border-y border-border bg-surface">
          <div className="grid-lines absolute inset-0 opacity-40" aria-hidden="true" />
          <div className="relative mx-auto max-w-6xl px-5 py-24 sm:py-32">
            <p className="eyebrow text-primary">02 — Hosta</p>
            <h2 className="display mt-4 max-w-2xl text-5xl sm:text-6xl">
              Hemma eller online dygnet runt.
            </h2>
            <p className="mt-5 max-w-xl text-lg text-muted-foreground">
              Servern körs utan spelet och utan grafikkort. Starta den på din egen dator, eller
              flytta den till en hyrd server när communityn växer.
            </p>
            <div className="mt-12 grid gap-5 md:grid-cols-2">
              {[
                {
                  h: "Din dator",
                  p: "Starta en server direkt från launchern med ett klick.",
                  f: "För att testa och spela med vänner",
                },
                {
                  h: "En hyrd server",
                  p: "Installera serverpaketet på Windows eller Linux och låt den rulla.",
                  f: "För en community som alltid är online",
                },
              ].map((c) => (
                <div key={c.h} className="border border-border bg-background p-7">
                  <h3 className="display text-3xl">{c.h}</h3>
                  <p className="mt-3 text-muted-foreground">{c.p}</p>
                  <p className="eyebrow mt-6 border-t border-border pt-4 text-xs text-signal">
                    {c.f}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="skapa" className="mx-auto max-w-6xl px-5 py-24 sm:py-32">
          <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-16">
            <div>
              <p className="eyebrow text-primary">03 — Skapa</p>
              <h2 className="display mt-4 text-5xl sm:text-6xl">Skripta i Lua.</h2>
              <p className="mt-5 max-w-md text-lg text-muted-foreground">
                Manifest, händelser och kommandon fungerar som du redan är van vid. Bygg jobb,
                fordon, butiker och hela ekonomier – och anpassa dina befintliga resurser.
              </p>
              <ul className="mt-7 flex flex-wrap gap-2">
                {["Lua", "JavaScript", "HTML & CSS", "Databas"].map((t) => (
                  <li key={t} className="border border-border px-3 py-1.5 font-mono text-xs">
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className="min-w-0 border border-border bg-surface">
              <div className="flex items-center gap-2 border-b border-border px-4 py-2.5 font-mono text-xs text-muted-foreground">
                <span className="h-2 w-2 bg-primary" /> server.lua
              </div>
              <pre className="overflow-x-auto p-5 font-mono text-[13px] leading-relaxed text-foreground/90">
                <code>{lua}</code>
              </pre>
              <div className="border-t border-border px-5 py-3 font-mono text-xs">
                <span className="text-signal">Alex</span> /parkera
                <br />
                <span className="text-primary">Garage</span> Fordonet står på plats 12
              </div>
            </div>
          </div>
        </section>

        <section id="sakerhet" className="border-y border-border bg-surface">
          <div className="mx-auto max-w-6xl px-5 py-24 sm:py-32">
            <p className="eyebrow text-primary">04 — Säkerhet</p>
            <h2 className="display mt-4 text-5xl sm:text-6xl">Säkert från grunden.</h2>
            <p className="mt-5 max-w-xl text-lg text-muted-foreground">
              Skyddet är en del av SIXM. Ingen server kan stänga av det.
            </p>
            <div className="mt-12 grid gap-px border border-border bg-border md:grid-cols-3">
              {security.map((s) => (
                <div key={s.title} className="bg-background p-7">
                  <s.icon className="h-7 w-7 text-primary" />
                  <h3 className="display mt-5 text-2xl">{s.title}</h3>
                  <p className="mt-2 text-muted-foreground">{s.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="fragor" className="mx-auto max-w-3xl px-5 py-24 sm:py-32">
          <h2 className="display text-5xl sm:text-6xl">Frågor & svar</h2>
          <Accordion type="single" collapsible className="mt-10 border-t border-border">
            {faq.map((f) => (
              <AccordionItem key={f.q} value={f.q}>
                <AccordionTrigger className="py-5 text-left text-lg font-semibold">
                  {f.q}
                </AccordionTrigger>
                <AccordionContent className="text-base text-muted-foreground">
                  {f.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-10 sm:flex-row sm:items-center sm:justify-between">
          <Logo />
          <p className="max-w-md text-sm text-muted-foreground">
            SIXM är ett oberoende projekt och är inte knutet till någon spelutgivare. Alla
            varumärken tillhör sina respektive ägare.
          </p>
        </div>
      </footer>
    </div>
  );
}
