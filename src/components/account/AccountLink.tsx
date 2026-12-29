import { Link } from "@tanstack/react-router";
import { UserRound } from "lucide-react";

import { useAuth } from "@/components/account/AuthProvider";
import { AdminTag } from "@/components/features/AdminTag";
import { useFeature } from "@/components/features/useFeatures";
import { useBetaReturn } from "@/components/account/useBetaReturn";
import { useAvatarUrl, useProfile } from "@/components/account/useProfile";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const menuItem = "cursor-pointer rounded-sm px-3 py-2 text-sm";

/** Header control: "Sign in" for visitors; the member's own picture, name and account menu once signed in. */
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
  const { status, user, signOut, isAdmin } = useAuth();
  const hosting = useFeature("server_hosting");
  const betaReturn = useBetaReturn();
  const profile = useProfile(user?.id ?? null);
  const avatarUrl = useAvatarUrl(profile.data?.avatarPath ?? null);
  const signedIn = status === "signedIn";
  const label = signedIn ? (profile.data?.displayName ?? "Account") : "Sign in";
  const look = cn(
    "eyebrow inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm text-secondary-text transition-colors hover:bg-card hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
    compact ? "h-10 min-w-10 md:px-3" : "px-5 py-3 text-base",
    className,
  );
  const content = (
    <>
      {signedIn && avatarUrl ? (
        <img
          src={avatarUrl}
          alt=""
          width={24}
          height={24}
          className="h-6 w-6 shrink-0 rounded-full object-cover"
        />
      ) : (
        <UserRound className={compact ? "h-4 w-4" : "h-5 w-5"} aria-hidden="true" />
      )}
      <span className={cn("max-w-32 truncate", compact && "hidden md:inline lg:hidden xl:inline")}>
        {label}
      </span>
    </>
  );

  if (!signedIn) {
    return (
      <Link
        to="/account"
        search={betaReturn}
        {...(onNavigate ? { onClick: onNavigate } : {})}
        {...(compact ? { "aria-label": label } : {})}
        className={look}
      >
        {content}
      </Link>
    );
  }

  const go = onNavigate ? { onClick: onNavigate } : {};
  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label={`Your account: ${label}`} className={look}>
        {content}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56 rounded-md border-border bg-card p-1">
        {isAdmin ? (
            <DropdownMenuItem asChild className={menuItem}>
              <Link to="/admin" {...go}>
                Site panel (Admin)
              </Link>
            </DropdownMenuItem>
        ) : null}
        {hosting.allowed ? (
          <>
            <DropdownMenuItem asChild className={menuItem}>
              <Link to="/dashboard" {...go}>
                Dashboard
                <AdminTag feature="server_hosting" />
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className={menuItem}>
              <Link to="/dashboard/servers" {...go}>
                My servers
                <AdminTag feature="server_hosting" />
              </Link>
            </DropdownMenuItem>
          </>
        ) : null}
        <DropdownMenuItem asChild className={menuItem}>
          <Link to="/tester" {...go}>
            My beta access
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className={menuItem}>
          <Link to="/account" {...go}>
            Account settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem className={menuItem} onSelect={() => void signOut()}>
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
