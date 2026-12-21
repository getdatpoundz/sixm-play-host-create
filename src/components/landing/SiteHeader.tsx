import { Link } from "@tanstack/react-router";
import { Menu } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { AccountLink } from "@/components/account/AccountLink";
import { DiscordButton, DownloadButton, RegistrationButton } from "@/components/landing/Buttons";
import { Logo } from "@/components/landing/Logo";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

const nav = [
  { href: "#top", label: "Home" },
  { href: "#how-it-works", label: "How It Works" },
  { href: "#features", label: "Features" },
  { href: "#server-owners", label: "Server Owners" },
  { href: "#roadmap", label: "Roadmap" },
  { href: "#faq", label: "FAQ" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const destination = useRef<string | null>(null);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 24);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <header
      data-scrolled={scrolled}
      className={cn(
        "fixed inset-x-0 top-0 z-40 border-b transition-colors duration-300",
        scrolled
          ? "border-border bg-background/92 backdrop-blur-md"
          : "border-transparent bg-background/35 backdrop-blur-sm",
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-5 sm:gap-6">
        <a href="#top" aria-label="SIXM home" className="shrink-0">
          <Logo className="h-6 sm:h-7" />
        </a>
        <nav className="hidden items-center gap-7 xl:flex" aria-label="Main">
          {nav.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="eyebrow text-foreground/75 transition-colors hover:text-primary"
            >
              {item.label}
            </a>
          ))}
          <Link to="/marketplace" className="eyebrow text-foreground/75 transition-colors hover:text-primary">
            Marketplace
          </Link>
        </nav>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <DiscordButton size="sm" className="hidden md:inline-flex" />
          <AccountLink compact />
          <DownloadButton size="sm" className="hidden px-3 sm:inline-flex sm:px-4" />
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                aria-label="Open menu"
                className="inline-flex h-10 w-10 items-center justify-center border border-foreground/30 text-foreground transition-colors hover:border-foreground xl:hidden"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>
            </SheetTrigger>
            <SheetContent
              side="right"
              className="flex w-[min(90vw,26rem)] flex-col border-border bg-surface p-0"
              onCloseAutoFocus={(event) => {
                if (!destination.current) return;
                event.preventDefault();
                document.getElementById(destination.current.slice(1))?.scrollIntoView();
                destination.current = null;
              }}
            >
              <SheetHeader className="border-b border-border px-6 py-5 text-left">
                <SheetTitle className="display text-3xl">Menu</SheetTitle>
                <SheetDescription>Register now · Launcher coming soon</SheetDescription>
              </SheetHeader>
              <nav className="grid flex-1 content-start overflow-y-auto px-3 py-2" aria-label="Mobile">
                {nav.map((item, index) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => {
                      destination.current = item.href;
                      setOpen(false);
                    }}
                    className="flex items-center justify-between border-b border-border px-3 py-4 transition-colors hover:text-primary"
                  >
                    <span className="display text-3xl">{item.label}</span>
                    <span className="font-mono text-xs text-muted-foreground">0{index + 1}</span>
                  </a>
                ))}
                <Link
                  to="/marketplace"
                  onClick={() => setOpen(false)}
                  className="flex items-center justify-between px-3 py-4 transition-colors hover:text-primary"
                >
                  <span className="display text-3xl">Marketplace</span>
                  <span className="font-mono text-xs text-muted-foreground">0{nav.length + 1}</span>
                </Link>
              </nav>
              <div className="grid gap-2 border-t border-border p-5">
                <RegistrationButton className="w-full" onNavigate={() => setOpen(false)} />
                <DownloadButton className="w-full" />
                <AccountLink className="w-full" onNavigate={() => setOpen(false)} />
                <DiscordButton className="w-full" />
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
