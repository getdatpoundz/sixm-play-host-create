import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

import { Logo } from "@/components/landing/Logo";

export function AccountShell({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string;
  title: ReactNode;
  intro: string;
  children: ReactNode;
}) {
  return (
    <div className="relative isolate flex min-h-svh flex-col bg-background">
      <div className="grid-lines absolute inset-0 -z-10 opacity-40" aria-hidden="true" />
      <header className="border-b border-border bg-background/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-5">
          <Link to="/" aria-label="SIXM home" className="shrink-0">
            <Logo />
          </Link>
          <Link
            to="/"
            className="eyebrow inline-flex items-center gap-2 text-sm text-foreground/75 transition-colors hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to home
          </Link>
        </div>
      </header>
      <main className="mx-auto grid w-full max-w-7xl flex-1 content-center gap-10 px-5 py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)] lg:items-center lg:gap-20 lg:py-20">
        <div>
          <p className="eyebrow text-xs text-primary">{eyebrow}</p>
          <h1 className="display mt-4 text-5xl sm:text-6xl lg:text-7xl">{title}</h1>
          <p className="mt-5 max-w-md text-lg text-foreground/80">{intro}</p>
        </div>
        <section className="border border-border bg-surface p-6 sm:p-8">{children}</section>
      </main>
    </div>
  );
}
