import { Link } from "@tanstack/react-router";
import { UserRound } from "lucide-react";

import { useAuth } from "@/components/account/AuthProvider";
import { cn } from "@/lib/utils";

/** Header control: "Sign in" for visitors, "Account" once a session is restored. */
export function AccountLink({
  compact = false,
  onNavigate,
  className,
}: {
  /** Icon only below the md breakpoint, to fit the phone header. */
  compact?: boolean;
  onNavigate?: () => void;
  className?: string;
}) {
  const { status } = useAuth();
  const label = status === "signedIn" ? "Account" : "Sign in";
  return (
    <Link
      to="/account"
      {...(onNavigate ? { onClick: onNavigate } : {})}
      {...(compact ? { "aria-label": label } : {})}
      className={cn(
        "eyebrow inline-flex shrink-0 items-center justify-center gap-2 border border-foreground/40 bg-background/40 text-sm text-foreground backdrop-blur-sm transition-colors hover:border-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        compact ? "h-10 w-10 md:w-auto md:px-4" : "px-7 py-4 text-base",
        className,
      )}
    >
      <UserRound className={compact ? "h-4 w-4" : "h-5 w-5"} aria-hidden="true" />
      <span className={compact ? "hidden md:inline" : undefined}>{label}</span>
    </Link>
  );
}
