import { Link } from "@tanstack/react-router";
import { ArrowUpRight, ChevronDown, Menu } from "lucide-react";
import { useState } from "react";

import { AccountLink } from "@/components/account/AccountLink";
import { useAuth } from "@/components/account/AuthProvider";
import { useBetaReturn } from "@/components/account/useBetaReturn";
import { DiscordButton, RegistrationButton } from "@/components/landing/Buttons";
import { Logo } from "@/components/landing/Logo";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { upcomingPaths, upcomingSections } from "@/lib/upcoming";

const sections = [
  ["server-owners", "FiveM to SIXM"],
  ["beta", "Beta draw"],
  ["community", "Events"],
  ["roadmap", "Roadmap"],
] as const;

const topLink =
  "inline-flex min-h-10 items-center gap-1.5 rounded-md px-2.5 text-sm font-medium text-secondary-text transition-colors hover:bg-card hover:text-foreground data-[status=active]:bg-card data-[status=active]:text-foreground";

function MainLinks({ close }: { close?: () => void }) {
  const { isAdmin } = useAuth();
  const linkStyle = close ? "block border-b border-border py-3.5 font-medium" : topLink;
  return (
    <>
      {sections.map(([hash, name]) => (
        <Link
          key={hash}
          to="/"
          hash={hash}
          activeOptions={{ includeHash: true }}
          className={linkStyle}
          onClick={close}
        >
          {name}
        </Link>
      ))}
      {isAdmin ? (
        <Link to="/server-hosting" className={linkStyle} onClick={close}>
          Hosting (admin)
        </Link>
      ) : null}
    </>
  );
}

function UpcomingLinks({ close }: { close: () => void }) {
  return (
    <nav aria-label="Coming soon" className="grid gap-1">
      {upcomingPaths.map((path) => (
        <Link
          key={path}
          to={path}
          onClick={close}
          className="flex items-center justify-between gap-6 rounded-md px-3 py-3 text-secondary-text hover:bg-accent hover:text-foreground"
        >
          {upcomingSections[path].name}
          <ArrowUpRight aria-hidden="true" />
        </Link>
      ))}
    </nav>
  );
}

export function SiteHeader() {
  const betaReturn = useBetaReturn();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const closeMenu = () => setOpen(false);
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-border bg-background">
      <div className="site-width flex h-16 items-center gap-3 lg:gap-5 xl:gap-10">
        <Link to="/" aria-label="SIXM home" className="shrink-0">
          <Logo className="h-5 sm:h-6" />
        </Link>
        <nav aria-label="Main" className="hidden items-center whitespace-nowrap lg:flex xl:gap-1">
          <MainLinks />
          <Popover open={expanded} onOpenChange={setExpanded}>
            <PopoverTrigger className={topLink}>
              Coming soon
              <ChevronDown className={expanded ? "rotate-180" : ""} aria-hidden="true" />
            </PopoverTrigger>
            <PopoverContent
              align="start"
              sideOffset={10}
              className="w-56 p-2 text-sm"
              aria-label="Upcoming sections"
            >
              <UpcomingLinks close={() => setExpanded(false)} />
            </PopoverContent>
          </Popover>
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <AccountLink compact />
          <RegistrationButton size="sm" className="hidden sm:inline-flex" />
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                aria-label="Open menu"
                className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border hover:bg-card lg:hidden"
              >
                <Menu aria-hidden="true" />
              </button>
            </SheetTrigger>
            <SheetContent
              side="right"
              className="flex w-[min(94vw,28rem)] flex-col gap-0 border-border bg-surface p-0"
            >
              <SheetHeader className="border-b border-border px-6 py-5 text-left">
                <SheetTitle className="display text-xl">Explore SIXM</SheetTitle>
                <SheetDescription className="sr-only">
                  Beta signup, events and upcoming features.
                </SheetDescription>
              </SheetHeader>
              <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-4">
                <nav aria-label="Main">
                  <Link
                    to="/"
                    onClick={closeMenu}
                    className="block border-b border-border py-3.5 font-medium"
                  >
                    Home
                  </Link>
                  <MainLinks close={closeMenu} />
                  <Link
                    to="/account"
                    search={betaReturn}
                    onClick={closeMenu}
                    className="block border-b border-border py-3.5 font-medium"
                  >
                    Your account
                  </Link>
                </nav>
                <h2 className="mt-6 mb-2 text-sm text-muted-foreground">Coming soon</h2>
                <div className="-mx-3">
                  <UpcomingLinks close={closeMenu} />
                </div>
              </div>
              <div className="grid shrink-0 gap-2 border-t border-border p-4">
                <RegistrationButton onNavigate={closeMenu} />
                <DiscordButton size="sm" />
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
