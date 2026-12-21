import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Download } from "lucide-react";

import { useAuth } from "@/components/account/AuthProvider";

import { cn } from "@/lib/utils";
import { DISCORD_URL } from "@/lib/site";

const base =
  "eyebrow inline-flex shrink-0 items-center justify-center gap-2 transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

const sizes = {
  sm: "px-4 py-2.5 text-sm",
  lg: "px-7 py-4 text-base",
  xl: "gap-3 px-8 py-7 text-xl sm:px-16 sm:py-11 sm:text-3xl",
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
  return (
    <button
      type="button"
      disabled
      aria-label="Download soon"
      {...(describedBy ? { "aria-describedby": describedBy } : {})}
      className={cn(
        base,
        sizes[size],
        "cursor-not-allowed border border-foreground/25 text-foreground/55",
        tone === "inverse" && "border-primary-foreground/30 text-primary-foreground/60",
        className,
      )}
    >
      <Download aria-hidden="true" className={size === "xl" ? "h-7 w-7 sm:h-9 sm:w-9" : size === "lg" ? "h-5 w-5" : "h-4 w-4"} />
      {shortOnPhones ? <span>Download<span className="hidden sm:inline"> soon</span></span> : "Download soon"}
    </button>
  );
}

export function RegistrationButton({
  tone = "primary", className, onNavigate,
}: {
  tone?: "primary" | "inverse";
  className?: string;
  onNavigate?: () => void;
}) {
  const { status } = useAuth();
  const signedIn = status === "signedIn";
  return (
    <Link
      to="/account"
      search={signedIn ? {} : { mode: "signup" }}
      {...(onNavigate ? { onClick: onNavigate } : {})}
      className={cn(base, sizes.lg,
        tone === "primary"
          ? "bg-primary text-primary-foreground hover:bg-foreground hover:text-background"
          : "bg-primary-foreground text-primary hover:bg-background",
        className,
      )}
    >
      {signedIn ? "Your account" : "Register now"}
      <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
    </Link>
  );
}

export function DiscordButton({
  size = "lg",
  tone = "outline",
  className,
}: {
  size?: Size;
  tone?: "outline" | "inverse";
  className?: string;
}) {
  const classes = cn(
    base,
    sizes[size],
    tone === "outline"
      ? "border border-foreground/40 bg-background/40 text-foreground backdrop-blur-sm hover:border-foreground"
      : "border border-primary-foreground/40 text-primary-foreground hover:bg-primary-foreground hover:text-primary",
    className,
  );
  return (
    <a href={DISCORD_URL} target="_blank" rel="noreferrer" className={classes}>
      <DiscordIcon className={size === "lg" ? "h-5 w-5" : "h-4 w-4"} />
      Join Discord
    </a>
  );
}

export function ReleaseMeta({ id, className }: { id?: string; className?: string }) {
  return (
    <p {...(id ? { id } : {})} className={cn("font-mono text-xs text-muted-foreground", className)}>
      Launcher ready · Public downloads coming with the servers.
    </p>
  );
}

export function StatusTag({ status }: { status: "Alpha" | "In Development" | "Planned" }) {
  return (
    <span
      className={cn(
        "eyebrow inline-flex items-center gap-2 border px-2.5 py-1 text-xs",
        status === "Alpha" && "border-primary bg-primary text-primary-foreground",
        status === "In Development" && "border-primary/60 bg-background/70 text-primary",
        status === "Planned" && "border-foreground/30 bg-background/70 text-foreground/80",
      )}
    >
      {status === "Alpha" ? "Alpha feature" : status}
    </span>
  );
}
