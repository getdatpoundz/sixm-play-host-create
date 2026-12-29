import { Link } from "@tanstack/react-router";
import { ArrowUpRight, ChevronDown, Menu } from "lucide-react";
import { useState } from "react";

import { AccountLink } from "@/components/account/AccountLink";
import { useAuth } from "@/components/account/AuthProvider";
import { useBetaReturn } from "@/components/account/useBetaReturn";
import { AdminTag } from "@/components/features/AdminTag";
import { useFeatures } from "@/components/features/useFeatures";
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
import { FEATURES, FEATURE_IDS } from "@/lib/features";

const topLink =
  "inline-flex min-h-10 items-center gap-1.5 rounded-md px-2.5 text-sm font-medium text-secondary-text transition-colors hover:bg-card hover:text-foreground data-[status=active]:bg-card data-[status=active]:text-foreground";

function MainLinks({ close }: { close?: () => void }) {
  const look = {
    className: close ? "block border-b border-border py-3.5 font-medium" : topLink,
    activeOptions: { includeHash: true },
    ...(close ? { onClick: close } : {}),
  };
  return (
    <>
      <Link to="/" hash="beta" {...look}>
        Beta
      </Link>
      <Link to="/" hash="community" {...look}>
        Discord
      </Link>
      <Link to="/partners" {...look} activeOptions={{ includeSearch: false }}>
        Partnerships
      </Link>
      <Link to="/" hash="roadmap" {...look}>
        Roadmap
      </Link>
    </>
  );
}

/** "Coming soon" while nothing is open and the visitor is not an admin. */
function usePlatformLabel() {
  const access = useFeatures();
  const { isAdmin } = useAuth();
  return isAdmin || FEATURE_IDS.some((id) => access[id]) ? "Platform" : "Coming soon";
}

function PlatformLinks({ label, close }: { label: string; close: () => void }) {
  const access = useFeatures();
  const { isAdmin } = useAuth();
  return (
    <nav aria-label={label} className="grid gap-1">
      {FEATURE_IDS.map((id) => (
        <Link
          key={id}
          to={FEATURES[id].path}
          onClick={close}
          className="flex items-center justify-between gap-6 rounded-md px-3 py-3 text-secondary-text hover:bg-accent hover:text-foreground"
        >
          <span>
            {FEATURES[id].name}
            <AdminTag feature={id} />
            {label === "Platform" && !isAdmin && !access[id] ? (
              <span className="text-xs text-muted-foreground"> Coming soon</span>
            ) : null}
          </span>
          <ArrowUpRight aria-hidden="true" />
        </Link>
      ))}
    </nav>
  );
}

export function SiteHeader() {
  const { status } = useAuth();
  const betaReturn = useBetaReturn();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const platform = usePlatformLabel();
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
              {platform}
              <ChevronDown className={expanded ? "rotate-180" : ""} aria-hidden="true" />
            </PopoverTrigger>
            <PopoverContent
              align="start"
              sideOffset={10}
              className="w-64 p-2 text-sm"
              aria-label={platform}
            >
              <PlatformLinks label={platform} close={() => setExpanded(false)} />
            </PopoverContent>
          </Popover>
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <AccountLink compact />
          {status !== "signedIn" ? <RegistrationButton size="sm" className="hidden sm:inline-flex" /> : null}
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
                  Beta signup, Discord, partnerships and upcoming features.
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
                    {status === "signedIn" ? "My account" : "Sign in"}
                  </Link>
                </nav>
                <h2 className="mt-6 mb-2 text-sm text-muted-foreground">{platform}</h2>
                <div className="-mx-3">
                  <PlatformLinks label={platform} close={closeMenu} />
                </div>
              </div>
              <div className="grid shrink-0 gap-2 border-t border-border p-4">
                {status === "signedOut" ? <RegistrationButton onNavigate={closeMenu} /> : null}
                <DiscordButton size="sm" />
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
