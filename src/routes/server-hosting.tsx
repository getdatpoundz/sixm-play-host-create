import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

import { RegistrationButton } from "@/components/landing/Buttons";
import { PlanCards } from "@/components/dashboard/PlanCards";
import { CommunityBlock } from "@/components/landing/CommunityBlock";
import hostingCity from "@/assets/path-host.jpg";
import { SectionHeading } from "@/components/landing/SectionHeading";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { SiteHeader } from "@/components/landing/SiteHeader";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { RequireAdmin } from "@/components/account/RequireAdmin";

export const Route = createFileRoute("/server-hosting")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ title: "SIXM" }, { name: "robots", content: "noindex" }] }),
  component: () => (
    <RequireAdmin>
      <ServerHostingPage />
    </RequireAdmin>
  ),
});

const guideLink =
  "eyebrow inline-flex items-center gap-2 py-2 text-sm text-secondary-text transition-colors hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";

const questions = [
  {
    question: "Can I create a SIXM server today?",
    answer:
      "You can register a server in your dashboard and receive its license today. Running it needs the SIXM development build, which is not publicly downloadable yet. Public servers and server listings are not open, and no release date has been announced.",
  },
  {
    question: "How many players can a server hold?",
    answer:
      "SIXM RP and Free Roam support 2 to 32 seats today. Private Duo has 2 seats and Squad has 4. Larger plan limits are planned and are not available until SIXM supports bigger worlds.",
  },
  {
    question: "Can I import my FiveM server?",
    answer:
      "A FiveM import tool is in testing. It reads server.cfg and resource manifests in your browser and flags resources and dependencies to review. It does not convert or run FiveM resources automatically. Keep a backup of your current setup.",
  },
  {
    question: "What do I need to host?",
    answer:
      "You host the server yourself: from the launcher's Host Server, or as a dedicated server on Node.js 24 or newer. SIXM does not provide server hardware, and no hosting partners have been announced.",
  },
  {
    question: "Does registration give me a launcher download?",
    answer:
      "No. Only admins can register servers during testing. Registration does not unlock a launcher download or a public server listing.",
  },
];

function ServerHostingPage() {
  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main className="pt-16">
        <section aria-labelledby="hosting-title">
          <div className="border-b border-border bg-surface">
            <div className="site-width grid items-center gap-8 py-12 md:grid-cols-2 lg:gap-16 lg:py-16">
              <div>
                <SectionHeading
                  as="h1"
                  id="hosting-title"
                  eyebrow="Server hosting · In testing"
                  title="Host your own SIXM server (admin)"
                >
                  Register your server to get its license. Start from scratch or check what needs to
                  change in your FiveM setup.
                </SectionHeading>
                <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                  <Link
                    to="/servers/create"
                    className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-primary px-5 font-semibold text-primary-foreground transition-colors hover:bg-foreground"
                  >
                    Create a server (admin) <ArrowUpRight aria-hidden="true" />
                  </Link>
                  <RegistrationButton className="border border-input bg-surface text-foreground hover:bg-card hover:text-foreground" />
                </div>
                <p className="mt-5 max-w-lg text-sm leading-relaxed text-muted-foreground">
                  Running a server requires the development build. Public servers and launcher
                  downloads are still closed.
                </p>
              </div>
              <img
                src={hostingCity}
                alt=""
                className="aspect-video w-full rounded-xl object-cover"
              />
            </div>
          </div>
        </section>

        <section aria-labelledby="hosting-plans" className="site-width pt-16 sm:pt-20">
          <div className="flex flex-wrap items-end justify-between gap-5 border-b border-border pb-8">
            <div>
              <h2 id="hosting-plans" className="headline text-4xl sm:text-5xl">
                Server plans (admin)
              </h2>
              <p className="mt-4 max-w-2xl text-muted-foreground">
                SIXM provides licenses and management tools. You supply the hardware. Starter is
                available now, and paid plans are still in development.
              </p>
            </div>
            <Link to="/servers/create" className={`${guideLink} shrink-0`}>
              Create a server (admin) <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-8">
            <PlanCards />
          </div>
        </section>

        <section aria-labelledby="hosting-paths" className="site-width py-16 sm:py-20">
          <div className="flex flex-wrap items-end justify-between gap-5 border-b border-border pb-8">
            <h2 id="hosting-paths" className="headline text-4xl sm:text-5xl">
              Server setup options (admin)
            </h2>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <article className="border border-border bg-card p-6 sm:p-8">
              <p className="text-sm text-muted-foreground">Planned</p>
              <h3 className="display mt-3 text-2xl">Start from scratch (admin)</h3>
              <p className="mt-4 max-w-lg text-base leading-relaxed text-secondary-text">
                Plan your scripts, menus and economy. Read the guide for supported game modes, setup
                requirements and current limits.
              </p>
              <Link to="/docs" hash="create-server" className={`${guideLink} mt-7`}>
                Read the setup guide (admin) <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </article>
            <article className="border border-border bg-card p-6 sm:p-8">
              <p className="text-sm text-muted-foreground">In testing</p>
              <h3 className="display mt-3 text-2xl">Bring a FiveM setup (admin)</h3>
              <p className="mt-4 max-w-lg text-base leading-relaxed text-secondary-text">
                The import tool reads your server.cfg and flags dependencies and resources to
                review. Adapt your existing work without assuming every resource will run unchanged.
              </p>
              <Link to="/fivem-import" className={`${guideLink} mt-7`}>
                Check your FiveM setup (admin){" "}
                <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </article>
          </div>
        </section>

        <section aria-labelledby="hosting-progress" className="bg-surface">
          <div className="site-width grid gap-10 py-16 lg:grid-cols-[1fr_1.5fr] lg:gap-20">
            <div>
              <h2 id="hosting-progress" className="headline text-4xl sm:text-5xl">
                When hosting opens (admin)
              </h2>
              <p className="mt-5 text-muted-foreground">
                Our current focus is keeping player movement and shared gameplay consistent across
                clients and hosted servers, before opening public access.
              </p>
            </div>
            <ol className="divide-y divide-border border-y border-border">
              {[
                [
                  "01",
                  "Multiplayer networking",
                  "In development",
                  "Refine synchronization, responsiveness and shared gameplay state.",
                ],
                [
                  "02",
                  "Public servers & launcher downloads",
                  "Next",
                  "Open public multiplayer alongside the downloadable launcher.",
                ],
                [
                  "03",
                  "Your own server",
                  "Planned",
                  "Build from scratch or adapt an existing FiveM setup.",
                ],
              ].map(([number, title, status, text]) => (
                <li key={number} className="grid grid-cols-[auto_minmax(0,1fr)] gap-5 py-6">
                  <span className="text-sm text-muted-foreground">{number}</span>
                  <div>
                    <p className="text-sm text-muted-foreground">{status}</p>
                    <h3 className="display mt-2 text-2xl">{title}</h3>
                    <p className="mt-2 text-muted-foreground">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section
          aria-labelledby="hosting-scripts"
          className="site-width flex flex-col justify-between gap-8 py-16 md:flex-row md:items-center"
        >
          <div>
            <h2 id="hosting-scripts" className="headline text-4xl sm:text-5xl">
              Free server scripts
            </h2>
            <p className="mt-4 max-w-2xl text-muted-foreground">
              Browse approved free community scripts, read their requirements or share your own.
              Review is not a guarantee of security or compatibility.
            </p>
          </div>
          <Link to="/marketplace" className={`${guideLink} shrink-0 self-start md:self-center`}>
            Explore free scripts <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </section>

        <CommunityBlock />

        <section aria-labelledby="hosting-faq">
          <div className="site-width grid gap-10 py-16 lg:grid-cols-[1fr_1.5fr] lg:items-start lg:gap-20">
            <div>
              <h2 id="hosting-faq" className="headline text-4xl sm:text-5xl">
                Hosting questions (admin)
              </h2>
              <p className="mt-5 text-muted-foreground">
                SIXM is independent and is not affiliated with FiveM or Rockstar Games.
              </p>
            </div>
            <Accordion type="single" collapsible className="border-t border-border">
              {questions.map(({ question, answer }) => (
                <AccordionItem key={question} value={question} className="border-border">
                  <AccordionTrigger className="gap-4 py-5 text-left text-base hover:text-primary hover:no-underline">
                    {question} (admin)
                  </AccordionTrigger>
                  <AccordionContent className="text-base leading-relaxed text-muted-foreground">
                    {answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
