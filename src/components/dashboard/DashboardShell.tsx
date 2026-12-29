import { AdminTag } from "@/components/features/AdminTag";
import { Link } from "@tanstack/react-router";
import {
  FolderInput,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Server,
  Settings,
  UserRound,
} from "lucide-react";
import { useState, type ReactNode } from "react";

import { useAuth } from "@/components/account/AuthProvider";
import { useAvatarUrl, useProfile } from "@/components/account/useProfile";
import { SiteHeader } from "@/components/landing/SiteHeader";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { FeatureStatus } from "@/lib/servers";

import { StatusBadge } from "./StatusBadge";

const item =
  "flex items-center gap-2 rounded-md px-3 py-2 text-sm text-secondary-text transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring data-[status=active]:bg-accent data-[status=active]:[&>svg]:text-primary data-[status=active]:text-foreground";

const later: { label: string; status: FeatureStatus }[] = [
  { label: "My purchases", status: "Planned" },
  { label: "Billing", status: "Planned" },
];

function Navigation({ onNavigate }: { onNavigate?: () => void }) {
  const { user, signOut } = useAuth();
  const profile = useProfile(user?.id ?? null);
  const avatarUrl = useAvatarUrl(profile.data?.avatarPath ?? null);
  const close = onNavigate ? { onClick: onNavigate } : {};
  return (
    <div className="flex h-full flex-col overflow-y-auto">
      <div className="flex items-center gap-3 border-b border-border px-4 py-4">
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt=""
            width={36}
            height={36}
            className="h-9 w-9 shrink-0 rounded-full object-cover"
          />
        ) : (
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border">
            <UserRound className="h-4 w-4" aria-hidden="true" />
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate font-semibold">{profile.data?.displayName ?? "Your account"}</p>
          <p className="truncate font-mono text-xs text-muted-foreground">{user?.email ?? ""}</p>
        </div>
      </div>
      <nav aria-label="Dashboard" className="grid gap-1 p-3">
        <Link to="/dashboard" activeOptions={{ exact: true }} className={item} {...close}>
          <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
          Dashboard<AdminTag feature="server_hosting" />
        </Link>
        <Link to="/dashboard/servers" className={item} {...close}>
          <Server className="h-4 w-4" aria-hidden="true" />
          My servers<AdminTag feature="server_hosting" />
        </Link>
        <Link to="/servers/create" className={item} {...close}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Create a server<AdminTag feature="server_hosting" />
        </Link>
        <Link to="/fivem-import" className={item} {...close}>
          <FolderInput className="h-4 w-4" aria-hidden="true" />
          FiveM import<AdminTag feature="developer_tools" />
        </Link>
        <Link to="/account" className={item} {...close}>
          <Settings className="h-4 w-4" aria-hidden="true" />
          Account settings
        </Link>
      </nav>
      <ul aria-label="Not available yet" className="grid gap-0.5 border-t border-border py-3">
        {later.map(({ label, status }) => (
          <li
            key={label}
            className="flex items-center justify-between gap-3 px-6 py-2 text-sm text-muted-foreground"
          >
            {label}<AdminTag feature="server_hosting" /> <StatusBadge status={status} />
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => void signOut()}
        className={`${item} mt-auto w-full border-t border-border px-6 py-4`}
      >
        <LogOut className="h-4 w-4" aria-hidden="true" />
        Sign out
      </button>
    </div>
  );
}

/** Signed-in workspace: persistent sidebar on desktop, a drawer on phones. */
export function DashboardShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-svh bg-background">
      <SiteHeader />
      <div className="mx-auto grid max-w-[92rem] pt-16 lg:grid-cols-[16rem_minmax(0,1fr)]">
        <aside className="sticky top-16 hidden h-[calc(100svh-4rem)] border-r border-border bg-card lg:block">
          <Navigation />
        </aside>
        <div className="min-w-0">
          <div className="border-b border-border px-5 py-2 lg:hidden">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <button
                  type="button"
                  className="eyebrow inline-flex items-center gap-2 py-2 text-xs text-foreground/85 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Menu className="h-4 w-4" aria-hidden="true" /> Dashboard menu<AdminTag feature="server_hosting" />
                </button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[min(88vw,20rem)] border-border bg-card p-0">
                <SheetHeader className="sr-only">
                  <SheetTitle>Dashboard menu<AdminTag feature="server_hosting" /></SheetTitle>
                  <SheetDescription>Your servers, scripts and account.</SheetDescription>
                </SheetHeader>
                <Navigation onNavigate={() => setOpen(false)} />
              </SheetContent>
            </Sheet>
          </div>
          <main className="px-5 py-8 sm:px-8 sm:py-10">{children}</main>
        </div>
      </div>
    </div>
  );
}

export function DashboardHeading({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
      <div className="min-w-0">
        <h1 className="display text-3xl sm:text-4xl">
          {title}<AdminTag feature="server_hosting" />
        </h1>
        {children ? <p className="mt-2 max-w-2xl text-muted-foreground">{children}</p> : null}
      </div>
      {action}
    </div>
  );
}
