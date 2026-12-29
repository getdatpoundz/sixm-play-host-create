import { AdminTag } from "@/components/features/AdminTag";
import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Download } from "lucide-react";

import { useAuth } from "@/components/account/AuthProvider";
import { useFeature } from "@/components/features/useFeatures";
import { useBetaReturn } from "@/components/account/useBetaReturn";

import { cn } from "@/lib/utils";
import { DISCORD_URL } from "@/lib/site";

const base =
  "inline-flex rounded-md font-semibold items-center justify-center gap-2 transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const sizes = {
  sm: "min-h-10 px-4 py-2 text-sm",
  lg: "min-h-12 px-5 py-3 text-base",
  xl: "min-h-16 px-8 py-4 text-lg",
};

type Size = keyof typeof sizes;

export function DiscordIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z" />
    </svg>
  );
}

export function DownloadButton({
  size = "lg",
  tone = "primary",
  describedBy,
  shortOnPhones = false,
  className,
}: {
  size?: Size;
  tone?: "primary" | "inverse";
  describedBy?: string;
  /** Shows just "Download" on narrow phones so the header fits; the full name stays for screen readers. */
  shortOnPhones?: boolean;
  className?: string;
}) {
  // Admins get the private build; the public file does not exist yet.
  const { adminOnly } = useFeature("public_download");
  if (adminOnly) {
    return (
      <Link
        to="/tester"
        {...(describedBy ? { "aria-describedby": describedBy } : {})}
        className={cn(base, sizes[size], "border border-input bg-surface text-foreground hover:bg-accent", className)}
      >
        <Download aria-hidden="true" className="size-4" />
        Download
        <AdminTag feature="public_download" />
      </Link>
    );
  }
  return (
    <button
      type="button"
      disabled
      aria-label="Download soon"
      {...(describedBy ? { "aria-describedby": describedBy } : {})}
      className={cn(
        base,
        sizes[size],
        "cursor-not-allowed border border-border bg-surface text-muted-foreground",
        tone === "inverse" && "border-primary-foreground/30 text-primary-foreground/60",
        className,
      )}
    >
      <Download aria-hidden="true" className="size-4" />
      {shortOnPhones ? (
        <span>
          Download<span className="hidden sm:inline"> soon</span>
        </span>
      ) : (
        "Download soon"
      )}
    </button>
  );
}

export function RegistrationButton({
  className,
  onNavigate,
  size = "lg",
}: {
  className?: string;
  onNavigate?: () => void;
  size?: Size;
}) {
  const { status } = useAuth();
  const betaReturn = useBetaReturn();
  const signedIn = status === "signedIn";
  return (
    <Link
      to={signedIn ? "/tester" : "/account"}
      search={signedIn ? {} : { mode: "signup", next: "tester", ...betaReturn }}
      {...(onNavigate ? { onClick: onNavigate } : {})}
      className={cn(
        base,
        sizes[size],
        "bg-primary text-primary-foreground hover:bg-foreground hover:text-background",
        className,
      )}
    >
      {signedIn ? "My beta access" : "Sign up for beta"}
      <ArrowUpRight className="size-4" aria-hidden="true" />
    </Link>
  );
}

export function DiscordButton({ size = "lg", className }: { size?: Size; className?: string }) {
  const classes = cn(
    base,
    sizes[size],
    "border border-input bg-surface text-foreground hover:bg-accent",
    className,
  );
  return (
    <a href={DISCORD_URL} target="_blank" rel="noreferrer" className={classes}>
      <DiscordIcon className="size-4" />
      Join Discord
    </a>
  );
}

export function ReleaseMeta({ id, className }: { id?: string; className?: string }) {
  return (
    <p {...(id ? { id } : {})} className={cn("font-mono text-xs text-muted-foreground", className)}>
      Public downloads open with public servers
    </p>
  );
}
