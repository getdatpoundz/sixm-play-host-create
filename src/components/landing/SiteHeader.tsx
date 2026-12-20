import { ArrowRight, Menu } from "lucide-react";
import { useRef, useState } from "react";

import { Logo } from "@/components/landing/Logo";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const nav = [
  { href: "#spela", label: "Spela" },
  { href: "#hosta", label: "Hosta" },
  { href: "#skapa", label: "Skapa" },
  { href: "#sakerhet", label: "Säkerhet" },
  { href: "#fragor", label: "Frågor" },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const destination = useRef<string | null>(null);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-5">
        <a href="#top" aria-label="SIXM">
          <Logo />
        </a>
        <nav className="hidden items-center gap-7 md:flex" aria-label="Huvudmeny">
          {nav.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="eyebrow text-muted-foreground transition-colors hover:text-foreground"
            >
              {item.label}
            </a>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          <a
            href="#spela"
            className="eyebrow hidden shrink-0 border-r-4 border-primary bg-foreground px-4 py-2.5 text-background transition-colors hover:bg-primary hover:text-primary-foreground sm:inline-flex"
          >
            Kom igång
          </a>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                aria-label="Öppna menyn"
                className="inline-flex h-10 w-10 items-center justify-center border border-border text-foreground transition-colors hover:border-foreground md:hidden"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>
            </SheetTrigger>
            <SheetContent
              side="right"
              className="w-[min(88vw,24rem)] border-border bg-surface p-0"
              onCloseAutoFocus={(event) => {
                if (!destination.current) return;
                event.preventDefault();
                document.getElementById(destination.current.slice(1))?.scrollIntoView();
                destination.current = null;
              }}
            >
              <SheetHeader className="border-b border-border px-6 py-5 text-left">
                <SheetTitle className="display text-3xl">Meny</SheetTitle>
                <SheetDescription>
                  Upptäck SIXM som spelare, serverägare eller skapare.
                </SheetDescription>
              </SheetHeader>
              <nav className="grid px-3 py-4" aria-label="Mobilmeny">
                {nav.map((item, index) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => {
                      destination.current = item.href;
                      setOpen(false);
                    }}
                    className="flex items-center justify-between border-b border-border px-3 py-5 transition-colors last:border-b-0 hover:text-primary"
                  >
                    <span className="display text-3xl">{item.label}</span>
                    <span className="font-mono text-xs text-muted-foreground">
                      0{index + 1}
                    </span>
                  </a>
                ))}
              </nav>
              <div className="px-6 pb-6">
                <a
                  href="#spela"
                  onClick={() => {
                    destination.current = "#spela";
                    setOpen(false);
                  }}
                  className="eyebrow flex items-center justify-between bg-primary px-5 py-4 text-primary-foreground"
                >
                  Kom igång <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
