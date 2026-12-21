import { Link } from "@tanstack/react-router";
import { ArrowUpRight, ChevronDown, Menu } from "lucide-react";
import { useEffect, useState } from "react";

import { AccountLink } from "@/components/account/AccountLink";
import { DiscordButton, DownloadButton, RegistrationButton } from "@/components/landing/Buttons";
import { Logo } from "@/components/landing/Logo";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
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

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 24);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <header data-scrolled={scrolled} className="fixed inset-x-0 top-0 z-40 border-b border-border bg-surface">
      <Popover open={expanded} onOpenChange={setExpanded}>
        <PopoverAnchor asChild>
          <div className="mx-auto grid h-16 max-w-[88rem] grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 sm:flex sm:gap-8">
            <Link to="/" aria-label="SIXM home" className="w-fit shrink-0 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring">
              <Logo className="h-6 sm:h-7" />
            </Link>
            <nav aria-label="Main" className="hidden flex-1 items-center gap-2 md:flex">
              <Link to="/" activeOptions={{ exact: true }} className={cn(topLink, "data-[status=active]:text-foreground")}>Home</Link>
              <PopoverTrigger asChild>
                <button type="button" className={cn(topLink, "group data-[state=open]:bg-card data-[state=open]:text-primary")}>
                  Marketplace <ChevronDown className="h-4 w-4 transition-transform group-data-[state=open]:rotate-180" aria-hidden="true" />
                </button>
              </PopoverTrigger>
              <a href={DISCORD_URL} target="_blank" rel="noreferrer" className={topLink}>Community</a>
            </nav>
            <div className="flex shrink-0 items-center gap-2 sm:ml-auto">
              <DiscordButton size="sm" className="hidden xl:inline-flex" />
              <AccountLink compact />
              <DownloadButton size="sm" className="hidden lg:inline-flex" />
              <Sheet open={open} onOpenChange={setOpen}>
                <SheetTrigger asChild>
                  <button type="button" aria-label="Open menu" className="inline-flex h-10 w-10 items-center justify-center border border-foreground/30 transition-colors hover:border-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring md:hidden">
                    <Menu className="h-5 w-5" aria-hidden="true" />
                  </button>
                </SheetTrigger>
                <SheetContent side="right" className="flex w-[min(94vw,30rem)] flex-col border-border bg-surface p-0">
                  <SheetHeader className="border-b border-border px-6 py-5 text-left">
                    <SheetTitle className="display text-3xl">Explore SIXM</SheetTitle>
                    <SheetDescription>Marketplace, your account and the community.</SheetDescription>
                  </SheetHeader>
                  <div className="min-h-0 flex-1 overflow-y-auto">
                    <Link to="/" onClick={() => setOpen(false)} className="display block border-b border-border px-6 py-5 text-3xl hover:text-primary">Home</Link>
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
        <PopoverContent align="center" sideOffset={0} collisionPadding={20} className="hidden w-[var(--radix-popover-trigger-width)] max-w-[88rem] rounded-none border-border bg-surface p-0 shadow-none md:block" aria-label="SIXM marketplace menu">
          <MenuColumns onNavigate={() => setExpanded(false)} />
          <div className="border-t border-border px-8 py-5">
            <Link to="/marketplace" onClick={() => setExpanded(false)} className="display inline-flex items-center gap-3 text-lg hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring">
              All scripts <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </PopoverContent>
      </Popover>
    </header>
  );
}
