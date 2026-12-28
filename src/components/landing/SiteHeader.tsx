import { useAuth } from "@/components/account/AuthProvider";
import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowUpRight, ChevronDown, Menu } from "lucide-react";
import { useRef, useState } from "react";

import { AccountLink } from "@/components/account/AccountLink";
import { DiscordButton, RegistrationButton } from "@/components/landing/Buttons";
import { Logo } from "@/components/landing/Logo";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { visibleDocumentation } from "@/lib/documentation";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { DISCORD_URL } from "@/lib/site";
import { cn } from "@/lib/utils";

const menuLink =
  "block py-2 text-sm font-medium text-secondary-text transition-colors hover:text-primary";
const topLink =
  "inline-flex h-10 items-center gap-2 rounded-md px-3 text-sm font-medium text-secondary-text transition-colors hover:bg-card hover:text-foreground data-[status=active]:bg-card data-[status=active]:text-foreground";

function MenuColumns({ onNavigate }: { onNavigate: () => void }) {
  const { isAdmin } = useAuth();
  return (
    <nav aria-label="Explore SIXM" className="grid lg:grid-cols-4">
      <div className="border-b border-border px-6 py-4 lg:border-b-0 lg:border-r lg:py-6">
        <h2 className="mb-2 text-base font-semibold">Discover scripts</h2>
        <Link to="/marketplace" className={menuLink} onClick={onNavigate}>
          Browse marketplace
        </Link>
        <p className="mt-3 hidden text-sm leading-relaxed text-muted-foreground lg:block">
          Free community scripts, reviewed before listing.
        </p>
      </div>
      <div className="border-b border-border px-6 py-4 lg:border-b-0 lg:border-r lg:py-6">
        <h2 className="mb-2 text-base font-semibold">For creators</h2>
        <Link to="/marketplace/publish" className={menuLink} onClick={onNavigate}>
          Publish a script
        </Link>
        <Link to="/marketplace/dashboard" className={menuLink} onClick={onNavigate}>
          Manage your scripts
        </Link>
        <p className="mt-3 hidden text-sm leading-relaxed text-muted-foreground lg:block">
          Share your work. New releases go through SIXM review.
        </p>
      </div>
      <div className="border-b border-border px-6 py-4 lg:border-b-0 lg:border-r lg:py-6">
        <h2 className="mb-2 text-base font-semibold">Your SIXM</h2>
        {isAdmin ? (
          <Link to="/dashboard" className={menuLink} onClick={onNavigate}>
            Your dashboard (admin)
          </Link>
        ) : null}
        <Link to="/account" className={menuLink} onClick={onNavigate}>
          Your account
        </Link>
        <Link to="/marketplace/dashboard" className={menuLink} onClick={onNavigate}>
          Your script library
        </Link>
        <p className="mt-3 hidden text-sm leading-relaxed text-muted-foreground lg:block">
          One account for your SIXM experience.
        </p>
      </div>
      <div className="px-6 py-4 lg:py-6">
        <h2 className="mb-2 text-base font-semibold">Community</h2>
        <a
          href={DISCORD_URL}
          target="_blank"
          rel="noreferrer"
          className={cn(menuLink, "flex items-center gap-2")}
          onClick={onNavigate}
        >
          Official Discord <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </a>
        <p className="mt-3 hidden text-sm leading-relaxed text-muted-foreground lg:block">
          Follow development and join the conversation.
        </p>
      </div>
    </nav>
  );
}

function DocumentationColumns({ onNavigate }: { onNavigate: () => void }) {
  const { isAdmin } = useAuth();
  const documentationGroups = visibleDocumentation(isAdmin);
  return (
    <nav
      aria-label="Documentation"
      className={isAdmin ? "grid lg:grid-cols-4" : "grid lg:grid-cols-3"}
    >
      {documentationGroups.map((group) => (
        <div
          key={group.title}
          className="border-b border-border py-4 last:border-0 lg:border-b-0 lg:border-r lg:p-6"
        >
          <h2 className="mb-2 text-base font-semibold">{group.title}</h2>
          {group.topics.map((topic) => (
            <Link
              key={topic.slug}
              to="/docs"
              hash={topic.slug}
              className={menuLink}
              onClick={onNavigate}
            >
              {topic.title}
            </Link>
          ))}
        </div>
      ))}
    </nav>
  );
}

export function SiteHeader() {
  const { isAdmin } = useAuth();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [panel, setPanel] = useState<"docs" | "marketplace">("docs");
  const trigger = useRef<HTMLButtonElement | null>(null);

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-border bg-background">
      <Popover open={expanded} onOpenChange={setExpanded}>
        <PopoverAnchor asChild>
          <div className="site-width flex h-16 items-center gap-3 lg:gap-6 xl:gap-12">
            <Link
              to="/"
              aria-label="SIXM home"
              className="w-fit shrink-0 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Logo className="h-5 sm:h-6" />
            </Link>
            <nav aria-label="Main" className="hidden flex-1 items-center gap-1 lg:flex">
              <Link to="/" activeOptions={{ exact: true }} className={topLink}>
                Home
              </Link>
              {(["docs", "marketplace"] as const).map((name) => (
                <button
                  key={name}
                  type="button"
                  aria-expanded={expanded && panel === name}
                  aria-controls={expanded && panel === name ? "sixm-nav-panel" : undefined}
                  onClick={(event) => {
                    trigger.current = event.currentTarget;
                    setPanel(name);
                    setExpanded(!(expanded && panel === name));
                  }}
                  className={cn(
                    topLink,
                    (expanded
                      ? panel === name
                      : pathname === `/${name}` || pathname.startsWith(`/${name}/`)) &&
                      "bg-card text-foreground",
                  )}
                >
                  {name === "docs" ? "Documentation" : "Marketplace"}
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 transition-transform",
                      expanded && panel === name && "rotate-180",
                    )}
                    aria-hidden="true"
                  />
                </button>
              ))}
              <Link to="/servers" className={topLink}>
                Servers
              </Link>
              {isAdmin ? (
                <Link to="/server-hosting" className={topLink}>
                  Hosting (admin)
                </Link>
              ) : null}
            </nav>
            <div className="ml-auto flex shrink-0 items-center gap-2">
              <AccountLink compact />
              <a
                href={DISCORD_URL}
                target="_blank"
                rel="noreferrer"
                className="hidden px-2 py-3 text-sm font-medium hover:text-primary lg:inline-flex xl:hidden"
              >
                Discord
              </a>
              <DiscordButton size="sm" className="hidden xl:inline-flex" />
              <Sheet open={open} onOpenChange={setOpen}>
                <SheetTrigger asChild>
                  <button
                    type="button"
                    aria-label="Open menu"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border transition-colors hover:bg-card focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
                  >
                    <Menu className="h-5 w-5" aria-hidden="true" />
                  </button>
                </SheetTrigger>
                <SheetContent
                  side="right"
                  className="flex w-[min(94vw,30rem)] flex-col gap-0 border-border bg-surface p-0"
                >
                  <SheetHeader className="border-b border-border px-6 py-5 text-left">
                    <SheetTitle className="display text-xl">Explore SIXM</SheetTitle>
                    <SheetDescription className="sr-only">
                      Documentation, marketplace and your account.
                    </SheetDescription>
                  </SheetHeader>
                  <div className="min-h-0 flex-1 overflow-y-auto">
                    <Link
                      to="/"
                      onClick={() => setOpen(false)}
                      className="block border-b border-border px-6 py-4 text-base font-medium hover:text-primary"
                    >
                      Home
                    </Link>
                    <Accordion type="single" collapsible className="border-b border-border px-6">
                      <AccordionItem value="documentation" className="border-0">
                        <AccordionTrigger className="py-4 text-base hover:no-underline">
                          Documentation
                        </AccordionTrigger>
                        <AccordionContent>
                          <Link to="/docs" className={menuLink} onClick={() => setOpen(false)}>
                            All documentation
                          </Link>
                          <DocumentationColumns onNavigate={() => setOpen(false)} />
                        </AccordionContent>
                      </AccordionItem>
                    </Accordion>
                    <Link
                      to="/servers"
                      onClick={() => setOpen(false)}
                      className="block border-b border-border px-6 py-4 text-base font-medium hover:text-primary"
                    >
                      Servers
                    </Link>
                    {isAdmin ? (
                      <Link
                        to="/server-hosting"
                        onClick={() => setOpen(false)}
                        className="block border-b border-border px-6 py-4 text-base font-medium hover:text-primary"
                      >
                        Host a server (admin)
                      </Link>
                    ) : null}
                    <MenuColumns onNavigate={() => setOpen(false)} />
                  </div>
                  <div className="grid shrink-0 gap-2 border-t border-border p-4">
                    <RegistrationButton className="w-full" onNavigate={() => setOpen(false)} />
                    <Link
                      to="/tester"
                      className="py-2 text-center text-sm hover:text-primary"
                      onClick={() => setOpen(false)}
                    >
                      Beta access
                    </Link>
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </PopoverAnchor>
        <PopoverContent
          align="center"
          sideOffset={0}
          collisionPadding={20}
          id="sixm-nav-panel"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            trigger.current?.focus({ preventScroll: true });
          }}
          className="hidden max-h-[calc(100dvh-5rem)] w-[var(--radix-popover-trigger-width)] max-w-[84rem] overflow-y-auto rounded-b-xl border-border bg-surface p-0 shadow-none lg:block"
          aria-label={panel === "docs" ? "SIXM documentation menu" : "SIXM marketplace menu"}
        >
          {panel === "docs" ? (
            <DocumentationColumns onNavigate={() => setExpanded(false)} />
          ) : (
            <MenuColumns onNavigate={() => setExpanded(false)} />
          )}
          <div className="border-t border-border px-8 py-5">
            <Link
              to={panel === "docs" ? "/docs" : "/marketplace"}
              onClick={() => setExpanded(false)}
              className="inline-flex items-center gap-2 text-base font-medium hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              {panel === "docs" ? "All documentation" : "All scripts"}{" "}
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </PopoverContent>
      </Popover>
    </header>
  );
}
