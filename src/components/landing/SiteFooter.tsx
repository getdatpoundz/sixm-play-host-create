import { Link } from "@tanstack/react-router";

import { Logo } from "@/components/landing/Logo";

const links = [
  { hash: "server-owners", label: "FiveM to SIXM" },
  { hash: "launcher", label: "Launcher" },
  { hash: "platform", label: "Play / Host / Create" },
  { hash: "roadmap", label: "Roadmap" },
  { hash: "faq", label: "FAQ" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-start lg:gap-16">
        <Logo />
        <div className="grid gap-6">
          <nav aria-label="Footer" className="flex flex-wrap gap-x-7 gap-y-3">
            {links.map((link) => (
              <Link
                key={link.hash}
                to="/"
                hash={link.hash}
                className="eyebrow text-xs text-muted-foreground transition-colors hover:text-primary"
              >
                {link.label}
              </Link>
            ))}
            <Link to="/marketplace" className="eyebrow text-xs text-muted-foreground transition-colors hover:text-primary">
              Script Marketplace
            </Link>
            <Link to="/tester" className="eyebrow text-xs text-muted-foreground transition-colors hover:text-primary">
              Tester access
            </Link>
          </nav>
          <p className="max-w-2xl text-sm text-muted-foreground">
            SIXM is an independent project and is not affiliated with, endorsed by or sponsored
            by Rockstar Games or Take-Two Interactive. All trademarks belong to their respective
            owners. GTA VI game files are not included.
          </p>
        </div>
      </div>
    </footer>
  );
}
