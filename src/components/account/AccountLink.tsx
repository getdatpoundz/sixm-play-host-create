import { Link } from "@tanstack/react-router";
import { UserRound } from "lucide-react";

import { useAuth } from "@/components/account/AuthProvider";
import { useAvatarUrl, useProfile } from "@/components/account/useProfile";
import { cn } from "@/lib/utils";

/** Header control: "Sign in" for visitors; the member's own picture and name once signed in. */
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
  const { status, user } = useAuth();
  const profile = useProfile(user?.id ?? null);
  const avatarUrl = useAvatarUrl(profile.data?.avatarPath ?? null);
  const signedIn = status === "signedIn";
  const label = signedIn ? (profile.data?.displayName ?? "Account") : "Sign in";
  return (
    <Link
      to="/account"
      {...(onNavigate ? { onClick: onNavigate } : {})}
      {...(compact ? { "aria-label": signedIn ? `Your account: ${label}` : label } : {})}
      className={cn(
        "eyebrow inline-flex shrink-0 items-center justify-center gap-2 border border-foreground/40 bg-background/40 text-sm text-foreground backdrop-blur-sm transition-colors hover:border-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        compact ? "h-10 min-w-10 md:px-3" : "px-7 py-4 text-base",
        className,
      )}
    >
      {signedIn && avatarUrl ? (
        <img src={avatarUrl} alt="" width={24} height={24} className="h-6 w-6 shrink-0 rounded-full object-cover" />
      ) : (
        <UserRound className={compact ? "h-4 w-4" : "h-5 w-5"} aria-hidden="true" />
      )}
      <span className={cn("max-w-32 truncate", compact && "hidden md:inline")}>{label}</span>
    </Link>
  );
}
