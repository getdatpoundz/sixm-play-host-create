import { Link } from "@tanstack/react-router";
import { ArrowUpRight, ChevronDown, Menu } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { AccountLink } from "@/components/account/AccountLink";
import { DiscordButton, DownloadButton, RegistrationButton } from "@/components/landing/Buttons";
import { Logo } from "@/components/landing/Logo";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { documentationGroups } from "@/lib/documentation";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { DISCORD_URL } from "@/lib/site";
import { cn } from "@/lib/utils";

const menuLink = "block py-2 text-base font-semibold text-muted-foreground transition-colors hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";
const topLink = "display inline-flex h-11 items-center gap-2 px-5 text-lg text-foreground/75 transition-colors hover:bg-card hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";

function MenuColumns({ onNavigate }: { onNavigate: () => void }) {
  return (
    <nav aria-label="Explore SIXM" className="grid md:grid-cols-4">
      <div className="border-b border-border p-6 md:border-b-0 md:border-r md:p-8">
        <h2 className="display mb-5 text-2xl">Discover scripts</h2>
        <Link to="/marketplace" className={menuLink} onClick={onNavigate}>Browse marketplace</Link>
        <p className="mt-5 text-sm leading-relaxed text-muted-foreground">Free community scripts, reviewed before listing.</p>
      </div>
      <div className="border-b border-border p-6 md:border-b-0 md:border-r md:p-8">
        <h2 className="display mb-5 text-2xl">For creators</h2>
        <Link to="/marketplace/publish" className={menuLink} onClick={onNavigate}>Publish a script</Link>
        <Link to="/marketplace/dashboard" className={menuLink} onClick={onNavigate}>Manage your scripts</Link>
        <p className="mt-5 text-sm leading-relaxed text-muted-foreground">Share your work. New releases go through SIXM review.</p>
      </div>
      <div className="border-b border-border p-6 md:border-b-0 md:border-r md:p-8">
        <h2 className="display mb-5 text-2xl">Your SIXM</h2>
        <Link to="/dashboard" className={menuLink} onClick={onNavigate}>Your dashboard</Link>
        <Link to="/account" className={menuLink} onClick={onNavigate}>Your account</Link>
        <Link to="/marketplace/dashboard" className={menuLink} onClick={onNavigate}>Your script library</Link>
        <p className="mt-5 text-sm leading-relaxed text-muted-foreground">One account for your SIXM experience.</p>
      </div>
      <div className="p-6 md:p-8">
        <h2 className="display mb-5 text-2xl">Community</h2>
        <a href={DISCORD_URL} target="_blank" rel="noreferrer" className={cn(menuLink, "flex items-center gap-2")} onClick={onNavigate}>
          Official Discord <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </a>
        <p className="mt-5 text-sm leading-relaxed text-muted-foreground">Follow development and join the conversation.</p>
      </div>
    </nav>
  );
}

function DocumentationColumns({ onNavigate }: { onNavigate: () => void }) {
  return (
    <nav aria-label="Documentation" className="grid md:grid-cols-4">
      {documentationGroups.map((group) => (
        <div key={group.title} className="border-b border-border p-6 last:border-0 md:border-b-0 md:border-r md:p-8">
          <h2 className="display mb-5 text-2xl">{group.title}</h2>
          {group.topics.map((topic) => (
            <Link key={topic.slug} to="/docs" hash={topic.slug} className={cn(menuLink, "px-3 hover:bg-card")} onClick={onNavigate}>{topic.title}</Link>
          ))}
        </div>
      ))}
    </nav>
  );
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [panel, setPanel] = useState<"docs" | "marketplace">("docs");
  const trigger = useRef<HTMLButtonElement | null>(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 24);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <header data-scrolled={scrolled} className="fixed inset-x-0 top-0 z-40 border-b border-border bg-surface/95 backdrop-blur-md transition-shadow data-[scrolled=true]:shadow-[var(--shadow-glow)]">
      <Popover open={expanded} onOpenChange={setExpanded}>
        <PopoverAnchor asChild>
          <div className="mx-auto grid h-16 max-w-[88rem] grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 sm:flex sm:gap-4 xl:gap-8">
            <Link to="/" aria-label="SIXM home" className="w-fit shrink-0 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring">
              <Logo className="h-6 sm:h-7" />
            </Link>
            <nav aria-label="Main" className="hidden flex-1 items-center gap-1 lg:flex">
              <Link to="/" activeOptions={{ exact: true }} className={cn(topLink, "data-[status=active]:text-foreground")}>Home</Link>
              {(["docs", "marketplace"] as const).map((name) => (
                <button key={name} type="button" aria-expanded={expanded && panel === name} aria-controls={expanded && panel === name ? "sixm-nav-panel" : undefined}
                  onClick={(event) => { trigger.current = event.currentTarget; setPanel(name); setExpanded(!(expanded && panel === name)); }}
                  className={cn(topLink, "group px-3 xl:px-5", expanded && panel === name && "bg-card text-primary")}>
                  {name === "docs" ? "Documentation" : "Marketplace"}
                  <ChevronDown className={cn("h-4 w-4 transition-transform", expanded && panel === name && "rotate-180")} aria-hidden="true" />
                </button>
              ))}
              <Link to="/servers" activeOptions={{ exact: true }} className={cn(topLink, "px-3 data-[status=active]:text-foreground xl:px-4")}>Servers</Link>
              <Link to="/server-hosting" className={cn(topLink, "hidden whitespace-nowrap px-3 data-[status=active]:text-foreground xl:inline-flex")}>Host a Server</Link>
              <a href={DISCORD_URL} target="_blank" rel="noreferrer" className={cn(topLink, "xl:hidden 2xl:inline-flex")}>Community</a>
            </nav>
            <div className="flex shrink-0 items-center gap-2 sm:ml-auto">
              <DiscordButton size="sm" className="hidden xl:inline-flex" />
              <AccountLink compact />
              <DownloadButton size="sm" className="hidden lg:inline-flex" />
              <Sheet open={open} onOpenChange={setOpen}>
                <SheetTrigger asChild>
                  <button type="button" aria-label="Open menu" className="inline-flex h-10 w-10 items-center justify-center border border-foreground/30 transition-colors hover:border-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring lg:hidden">
                    <Menu className="h-5 w-5" aria-hidden="true" />
                  </button>
                </SheetTrigger>
                <SheetContent side="right" className="flex w-[min(94vw,30rem)] flex-col border-border bg-surface p-0">
                  <SheetHeader className="border-b border-border px-6 py-5 text-left">
                    <SheetTitle className="display text-3xl">Explore SIXM</SheetTitle>
                    <SheetDescription>Documentation, marketplace and your account.</SheetDescription>
                  </SheetHeader>
                  <div className="min-h-0 flex-1 overflow-y-auto">
                    <Link to="/" onClick={() => setOpen(false)} className="display block border-b border-border px-6 py-5 text-3xl hover:text-primary">Home</Link>
                    <Accordion type="single" collapsible className="border-b border-border px-6">
                      <AccordionItem value="documentation" className="border-0">
                        <AccordionTrigger className="display py-5 text-3xl hover:no-underline">Documentation</AccordionTrigger>
                        <AccordionContent className="-mx-6"><DocumentationColumns onNavigate={() => setOpen(false)} /></AccordionContent>
                      </AccordionItem>
                    </Accordion>
                    <Link to="/servers" onClick={() => setOpen(false)} className="display block border-b border-border px-6 py-5 text-3xl hover:text-primary">Servers</Link>
                    <Link to="/server-hosting" onClick={() => setOpen(false)} className="display block border-b border-border px-6 py-5 text-3xl hover:text-primary">Host a Server</Link>
                    <MenuColumns onNavigate={() => setOpen(false)} />
                  </div>
                  <div className="grid gap-2 border-t border-border p-5">
                    <RegistrationButton className="w-full" onNavigate={() => setOpen(false)} />
                    <DownloadButton size="sm" className="w-full" />
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </PopoverAnchor>
        <PopoverContent align="center" sideOffset={0} collisionPadding={20} id="sixm-nav-panel" onCloseAutoFocus={(event) => { event.preventDefault(); trigger.current?.focus({ preventScroll: true }); }} className="hidden max-h-[calc(100dvh-5rem)] w-[var(--radix-popover-trigger-width)] max-w-[88rem] overflow-y-auto rounded-none border-border bg-surface p-0 shadow-none lg:block" aria-label={panel === "docs" ? "SIXM documentation menu" : "SIXM marketplace menu"}>
          {panel === "docs" ? <DocumentationColumns onNavigate={() => setExpanded(false)} /> : <MenuColumns onNavigate={() => setExpanded(false)} />}
          <div className="border-t border-border px-8 py-5">
            <Link to={panel === "docs" ? "/docs" : "/marketplace"} onClick={() => setExpanded(false)} className="display inline-flex items-center gap-3 text-lg hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring">
              {panel === "docs" ? "All documentation" : "All scripts"} <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </PopoverContent>
      </Popover>
    </header>
  );
}
