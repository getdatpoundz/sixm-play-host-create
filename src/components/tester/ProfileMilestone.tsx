import { BadgeCheck, Check, ChevronDown, Lock, Mail, UserRound, UsersRound } from "lucide-react";
import type { ComponentType } from "react";

import { DiscordJoin } from "@/components/account/DiscordJoin";
import { useDiscordState } from "@/components/account/useDiscordState";
import { DiscordIcon } from "@/components/landing/Buttons";
import { TicketIcon } from "@/components/tester/TicketIcon";
import { profileMilestone, type TicketProgress } from "@/lib/tester";
import { cn } from "@/lib/utils";

const ICONS: Record<string, ComponentType<{ className?: string }>> = { account: UserRound, email: Mail, discord: DiscordIcon, server: UsersRound };

/** The four profile steps. The ticket at the end shows only while the bonus is on and still means something. */
export function ProfileMilestone({ userId, tickets, reward }: { userId: string; tickets: TicketProgress; reward: boolean }) {
  const { steps, percent, next } = profileMilestone(tickets);
  const { data: discord } = useDiscordState(userId);
  const bonus = reward && tickets.bonusEnabled;
  const list = (
    <ol aria-label="Profile steps" className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
      {steps.map(({ id, label, done }) => {
        const Icon = ICONS[id]!;
        return (
          <li key={id} aria-current={id === next ? "step" : undefined} className="flex min-w-0 items-center gap-3 sm:grid sm:content-start sm:justify-items-start sm:gap-2">
            <span className={cn("grid size-9 shrink-0 place-items-center rounded-full border",
              done ? "border-primary bg-primary text-primary-foreground" : id === next ? "border-primary text-primary" : "border-input text-muted-foreground")}>
              {done ? <Check aria-hidden="true" /> : <Icon className="size-4" />}
            </span>
            <span className={cn("text-sm", done || id === next ? "font-medium" : "text-muted-foreground")}>
              {label}
              {done ? <span className="sr-only"> (done)</span> : null}
            </span>
          </li>
        );
      })}
    </ol>
  );

  if (!next) {
    return (
      <details data-testid="profile-milestone" className="group">
        <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-2 rounded-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
          <BadgeCheck className="size-6 text-primary" aria-hidden="true" />
          <h2 className="font-semibold">Profile completed</h2>
          {discord?.role === "verified" ? <span className="rounded-sm border border-primary px-2 py-0.5 text-xs font-semibold text-primary">SIXM VERIFIED</span> : null}
          <span className="ml-auto flex items-center gap-3 text-sm text-primary">
            {bonus && tickets.bonus ? <span className="inline-flex items-center gap-1.5 font-semibold"><TicketIcon className="h-4 w-auto" />+1 ticket earned</span> : "100%"}
            <ChevronDown className="text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
          </span>
        </summary>
        <div className="mt-6 animate-in fade-in duration-300">{list}</div>
      </details>
    );
  }

  return (
    <div data-testid="profile-milestone" className="grid gap-6">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="display text-2xl">Complete your profile</h2>
        <span className="display text-2xl text-primary">{percent}%</span>
      </div>
      <div className="flex items-center">
        <div role="progressbar" aria-label="Profile completion" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-accent">
          <div className="h-full rounded-full bg-primary transition-[width] duration-700" style={{ width: `${percent}%` }} />
        </div>
        {bonus ? (
          <span data-testid="milestone-reward" className="-ml-1 inline-flex shrink-0 items-center gap-2 rounded-md border border-primary/50 bg-surface px-3 py-2 text-sm font-semibold ticket-glow">
            <TicketIcon className="h-4 w-auto text-primary" />
            +1 TICKET
            <Lock className="size-3.5 text-muted-foreground" aria-hidden="true" />
            <span className="sr-only">(locked until 100%)</span>
          </span>
        ) : null}
      </div>
      {list}
      <DiscordJoin userId={userId} returnPath="/account" />
    </div>
  );
}
