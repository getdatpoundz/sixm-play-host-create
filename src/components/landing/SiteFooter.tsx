import { useAuth } from "@/components/account/AuthProvider";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { AdminTag } from "@/components/features/AdminTag";
import { useFeatures } from "@/components/features/useFeatures";
import { FEATURES, FEATURE_IDS } from "@/lib/features";

import { DiscordButton } from "@/components/landing/Buttons";
import { Logo } from "@/components/landing/Logo";
import { DISCORD_URL, YOUTUBE_URL } from "@/lib/site";

const item =
  "block py-2 text-sm text-muted-foreground transition-colors hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring";
const heading = "mb-2 text-sm font-semibold text-foreground";

/** The same footer on every page. `note` adds a page-specific line above the legal text. */
export function SiteFooter({ note }: { note?: ReactNode }) {
  const { isAdmin } = useAuth();
  const access = useFeatures();
  const open = FEATURE_IDS.some((id) => access[id]);
  return (
    <footer className="border-t border-border bg-surface">
      <div className="site-width grid gap-10 py-12 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,2fr)] lg:gap-16">
        <div>
          <Logo />
          <p className="mt-5 max-w-sm text-sm text-muted-foreground">
            An independent GTA VI multiplayer platform in development, built with its community.
          </p>
          <DiscordButton size="sm" className="mt-6" />
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          <div>
            <h2 className={heading}>Platform</h2>
            <Link to="/" hash="server-owners" className={item}>
              FiveM to SIXM
            </Link>
            <Link to="/" hash="launcher" className={item}>
              Launcher
            </Link>
            <Link to="/" hash="roadmap" className={item}>
              Roadmap
            </Link>
            <Link to="/" hash="faq" className={item}>
              FAQ
            </Link>
          </div>
          <div>
            <h2 className={heading}>{isAdmin || open ? "Platform features" : "Coming soon"}</h2>
            {FEATURE_IDS.map((id) => (
              <Link key={id} to={FEATURES[id].path} className={item}>
                {FEATURES[id].name}
                <AdminTag feature={id} />
              </Link>
            ))}
          </div>
          <div>
            <h2 className={heading}>Community</h2>
            <a href={DISCORD_URL} target="_blank" rel="noreferrer" className={item}>
              Discord events
            </a>
            <a href={YOUTUBE_URL} target="_blank" rel="noreferrer" className={item}>
              YouTube
            </a>
            <Link to="/partners" className={item}>
              Partnerships
            </Link>
            <Link to="/account" className={item}>
              Your account
            </Link>
            <Link to="/tester" className={item}>
              Beta access
            </Link>
          </div>
        </nav>
      </div>
      <div className="border-t border-border">
        <div className="site-width grid gap-2 py-6 text-xs text-muted-foreground">
          {note ? <p className="max-w-3xl">{note}</p> : null}
          <p className="max-w-3xl">
            SIXM is an independent project and is not affiliated with, endorsed by or sponsored by
            Rockstar Games or Take-Two Interactive. All trademarks belong to their respective
            owners. GTA VI game files are not included.
          </p>
        </div>
      </div>
    </footer>
  );
}
