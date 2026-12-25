import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, Network, Server, Workflow } from "lucide-react";

import { DiscordButton, RegistrationButton } from "@/components/landing/Buttons";
import { PlanCards } from "@/components/dashboard/PlanCards";
import { CommunityBlock } from "@/components/landing/CommunityBlock";
import { HeroBackdrop } from "@/components/landing/HeroBackdrop";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { pageHead } from "@/lib/seo";

export const Route = createFileRoute("/server-hosting")({
  staticData: { sitemap: true },
  head: () => pageHead({
    title: "SIXM Server Hosting — Build Your Own GTA 6 Server",
    description: "SIXM server hosting for GTA 6 (GTA VI): compare plans, register your server and license, adapt a FiveM setup and discover free scripts. Public servers are not open yet.",
    path: "/server-hosting",
  }),
  component: ServerHostingPage,
});

const guideLink = "eyebrow inline-flex items-center gap-2 border-b border-primary pb-2 text-sm text-primary transition-colors hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";

const questions = [
  { question: "Can I create a SIXM server today?", answer: "You can register a server in your dashboard and receive its license today. Running it needs the SIXM development build, which is not publicly downloadable yet. Public servers and server listings are not open, and no release date has been announced." },
  { question: "How many players can a server hold?", answer: "SIXM RP and Free Roam support 2 to 32 seats today. Private Duo has 2 seats and Squad has 4. Larger plan limits are planned and are not available until SIXM supports bigger worlds." },
  { question: "Can I import my FiveM server?", answer: "A FiveM import tool is in testing. It reads server.cfg and resource manifests in your browser and flags resources and dependencies to review. It does not convert or run FiveM resources automatically. Keep a backup of your current setup." },
  { question: "What do I need to host?", answer: "You host the server yourself: from the launcher's Host Server, or as a dedicated server on Node.js 24 or newer. SIXM does not provide server hardware, and no hosting partners have been announced." },
  { question: "Does registration give me a launcher download?", answer: "No. A SIXM account lets you register a server and get its license, but it does not unlock a launcher download or a public server listing. Follow official Discord announcements for access updates." },
];

function ServerHostingPage() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="pt-16">
        <section aria-labelledby="hosting-title">
          <div className="relative isolate overflow-hidden bg-hero">
            <HeroBackdrop />
            <div className="relative mx-auto grid max-w-7xl gap-12 px-5 py-14 sm:py-20 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:items-center">
              <div>
                <p className="eyebrow text-primary">SIXM / Server hosting</p>
                <h1 id="hosting-title" className="display mt-4 text-5xl sm:text-7xl">Your world.<br />Your rules.<br /><span className="text-primary">Your server.</span></h1>
                <p className="mt-6 max-w-xl text-lg text-foreground/85">Build a community, shape your gameplay and make GTA VI multiplayer your own. SIXM is developing the tools to start fresh or adapt your FiveM server.</p>
              </div>
              <div className="border border-foreground/15 bg-background p-6 shadow-[var(--shadow-glow)] sm:p-8">
                <p className="eyebrow text-primary">Own-server hosting · In testing</p>
                <h2 className="display mt-5 text-3xl sm:text-4xl">Get ready to create.</h2>
                <p className="mt-4 max-w-sm text-foreground/75">Register your server in your dashboard to get its license. Public servers and launcher downloads are not open yet.</p>
                <div className="mt-7 flex flex-wrap gap-3"><RegistrationButton /><DiscordButton size="sm" /></div>
                <p className="mt-4 max-w-sm font-mono text-xs text-foreground/60">Registration is open. <Link to="/servers/create" className="text-primary hover:text-foreground">Create a server</Link> once you are signed in.</p>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="hosting-plans" className="mx-auto max-w-7xl px-5 pt-20 sm:pt-24">
          <div className="flex flex-wrap items-end justify-between gap-5 border-b border-border pb-8">
            <div><p className="eyebrow text-primary">Plans</p><h2 id="hosting-plans" className="display mt-3 text-4xl sm:text-5xl">Start free. Grow later.</h2><p className="mt-4 max-w-2xl text-muted-foreground">SIXM provides the platform, licensing and management; you host the server yourself. Starter is available now. Paid plans cannot be bought yet.</p></div>
            <Link to="/servers/create" className={`${guideLink} shrink-0`}>Create a server <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link>
          </div>
          <div className="mt-8"><PlanCards /></div>
        </section>

        <section aria-labelledby="hosting-paths" className="mx-auto max-w-7xl px-5 py-20 sm:py-24">
          <div className="flex flex-wrap items-end justify-between gap-5 border-b border-border pb-8">
            <div><p className="eyebrow text-primary">Choose your starting point</p><h2 id="hosting-paths" className="display mt-3 text-4xl sm:text-5xl">Two ways to build your world.</h2></div>
            <span className="font-mono text-xs text-muted-foreground">Hosting tools are coming later</span>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <article className="lift border border-border bg-card p-7 sm:p-9">
              <Server aria-hidden="true" className="h-9 w-9 text-primary" />
              <p className="eyebrow mt-6 text-xs text-muted-foreground">01 / Start from scratch · Planned</p>
              <h3 className="display mt-3 text-4xl">Create something yours.</h3>
              <p className="mt-4 max-w-lg text-lg text-muted-foreground">Choose your scripts, menus and economy. The goal is to give first-time hosts a clear path from a new server to their own community.</p>
              <Link to="/docs" hash="create-server" className={`${guideLink} mt-7`}>Explore hosting plans <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link>
            </article>
            <article className="lift border border-border bg-card p-7 sm:p-9">
              <Workflow aria-hidden="true" className="h-9 w-9 text-primary" />
              <p className="eyebrow mt-6 text-xs text-muted-foreground">02 / Bring your FiveM setup · In testing</p>
              <h3 className="display mt-3 text-4xl">A new chapter for your server.</h3>
              <p className="mt-4 max-w-lg text-lg text-muted-foreground">The import tool reads your server.cfg and flags dependencies and resources to review. Adapt your existing work without assuming every resource will run unchanged.</p>
              <Link to="/fivem-import" className={`${guideLink} mt-7`}>Check your FiveM setup <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link>
            </article>
          </div>
        </section>

        <section aria-labelledby="hosting-progress" className="bg-surface">
          <div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 lg:grid-cols-[1fr_1.5fr] lg:gap-20">
            <div><Network aria-hidden="true" className="h-8 w-8 text-primary" /><p className="eyebrow mt-5 text-primary">What comes first</p><h2 id="hosting-progress" className="display mt-4 text-4xl sm:text-5xl">Built on synchronized multiplayer.</h2><p className="mt-5 text-muted-foreground">Our current focus is keeping player movement and shared gameplay consistent across clients and hosted servers, before opening public access.</p></div>
            <ol className="grid gap-3">
              {[
                ["01", "Multiplayer networking", "In development", "Refine synchronization, responsiveness and shared gameplay state."],
                ["02", "Public servers & launcher downloads", "Next", "Open public multiplayer alongside the downloadable launcher."],
                ["03", "Your own server", "Planned", "Build from scratch or adapt an existing FiveM setup."],
              ].map(([number, title, status, text]) => <li key={number} className="grid grid-cols-[auto_minmax(0,1fr)] gap-5 border border-border bg-card p-6"><span className="font-mono text-sm text-primary">{number}</span><div><p className="eyebrow text-xs text-primary">{status}</p><h3 className="display mt-2 text-2xl">{title}</h3><p className="mt-2 text-muted-foreground">{text}</p></div></li>)}
            </ol>
          </div>
        </section>

        <section aria-labelledby="hosting-scripts" className="mx-auto flex max-w-7xl flex-col justify-between gap-8 px-5 py-16 md:flex-row md:items-center">
          <div><p className="eyebrow text-primary">Script marketplace / Available now</p><h2 id="hosting-scripts" className="display mt-3 text-4xl">Start exploring your next resources.</h2><p className="mt-4 max-w-2xl text-muted-foreground">Browse approved free community scripts, read their requirements or share your own. Review is not a guarantee of security or compatibility.</p></div>
          <Link to="/marketplace" className={`${guideLink} shrink-0 self-start md:self-center`}>Explore free scripts <ArrowUpRight aria-hidden="true" className="h-4 w-4" /></Link>
        </section>

        <CommunityBlock />

        <section aria-labelledby="hosting-faq">
          <div className="mx-auto grid max-w-7xl gap-10 px-5 py-16 lg:grid-cols-[1fr_1.5fr] lg:gap-20">
            <div><p className="eyebrow text-primary">Before you begin</p><h2 id="hosting-faq" className="display mt-3 text-4xl sm:text-5xl">Hosting, explained.</h2><p className="mt-5 text-muted-foreground">SIXM is independent and is not affiliated with FiveM or Rockstar Games.</p></div>
            <Accordion type="single" collapsible className="grid gap-2">{questions.map(({question, answer}) => <AccordionItem key={question} value={question} className="border border-border bg-card px-5"><AccordionTrigger className="py-5 text-left text-lg hover:text-primary hover:no-underline">{question}</AccordionTrigger><AccordionContent className="text-base leading-relaxed text-muted-foreground">{answer}</AccordionContent></AccordionItem>)}</Accordion>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}