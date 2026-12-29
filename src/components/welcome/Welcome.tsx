import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, Navigate, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, BadgeCheck, CalendarDays, Check, Clock, Eye, MessagesSquare, Newspaper, ShieldCheck, UserPlus, Vote, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { ChangeDiscord, DiscordJoin, DiscordOutcomeNotice, OwnTabNotice } from "@/components/account/DiscordJoin";
import { LoadingPanel, Notice } from "@/components/account/Fields";
import { useDiscordActions } from "@/components/account/useDiscordActions";
import { useDiscordState } from "@/components/account/useDiscordState";
import { DiscordIcon } from "@/components/landing/Buttons";
import { SixmMark } from "@/components/landing/HeroBackdrop";
import { Logo } from "@/components/landing/Logo";
import { primaryButton } from "@/components/marketplace/styles";
import { InviteLink } from "@/components/tester/BetaTickets";
import { NameStep } from "@/components/tester/NameStep";
import { TicketIcon } from "@/components/tester/TicketIcon";
import { useBetaState } from "@/components/tester/useBetaState";
import type { DiscordOutcome } from "@/lib/discord";
import type { OnboardingState, OnboardingStep, TesterState, TicketProgress } from "@/lib/tester";
import { saveOnboarding } from "@/lib/tester.functions";
import { cn } from "@/lib/utils";

const STEPS = ["How it works", "Discord", "You’re in"] as const;
const CELEBRATION_MS = 3500;
const big = cn(primaryButton, "min-h-14 w-full text-lg");
const heading = "headline text-4xl uppercase focus:outline-hidden sm:text-6xl";

/** The whole page: no menu and no footer, so there is one thing to do at a time. */
export function WelcomeShell({ children, step }: { children: ReactNode; step?: OnboardingStep }) {
  return (
    <div className="relative isolate flex min-h-svh flex-col overflow-x-clip bg-background">
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
        <SixmMark className="absolute top-[8%] left-1/2 w-[150%] max-w-none -translate-x-1/2 text-surface animate-in fade-in zoom-in-95 duration-1000 sm:w-[70rem]" />
      </div>
      <header className="flex justify-center px-5 pt-6">
        <Link to="/" aria-label="SIXM home" className="rounded-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"><Logo /></Link>
      </header>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-5 pt-8 pb-6 sm:pt-12 sm:pb-12">
        {step ? <Meter step={step} /> : null}
        {children}
      </main>
    </div>
  );
}

function Meter({ step }: { step: OnboardingStep }) {
  return (
    <ol aria-label="Welcome steps" className="mb-8 grid grid-cols-3 gap-2 sm:mb-12">
      {STEPS.map((label, index) => {
        const reached = index < step;
        return (
          <li key={label} aria-current={index + 1 === step ? "step" : undefined} className={cn("text-xs sm:text-sm", index + 1 === step ? "font-semibold" : "text-muted-foreground")}>
            <span className="mb-2 block h-1 overflow-hidden rounded-full bg-accent" aria-hidden="true">
              <span className={cn("block h-full rounded-full bg-primary transition-[width] duration-500", reached ? "w-full" : "w-0")} />
            </span>
            {label}
          </li>
        );
      })}
    </ol>
  );
}

/** Loads where the account is in its one-time steps. Everyone without steps goes straight to the account page. */
export function Welcome({ userId, outcome }: { userId: string; outcome: DiscordOutcome | null }) {
  const { data, isPending, isFetching, refetch } = useBetaState(userId);
  if (isPending) return <WelcomeShell><LoadingPanel label="Preparing your account" /></WelcomeShell>;
  if (!data || (data.onboarding && !data.tickets)) {
    return (
      <WelcomeShell>
        <div className="grid gap-4">
          <h1 className={heading}>Almost there.</h1>
          <Notice tone="error">Your account could not be loaded. Try again.</Notice>
          <button type="button" disabled={isFetching} onClick={() => void refetch()} className={big}>Try again</button>
        </div>
      </WelcomeShell>
    );
  }
  if (!data.onboarding || !data.tickets) return <Navigate to="/account" search={outcome ? { discord: outcome } : {}} replace />;
  return <Steps userId={userId} state={data} onboarding={data.onboarding} tickets={data.tickets} outcome={outcome} />;
}

function Steps({ userId, state, onboarding, tickets, outcome }: {
  userId: string; state: TesterState; onboarding: OnboardingState; tickets: TicketProgress; outcome: DiscordOutcome | null;
}) {
  const client = useQueryClient();
  const navigate = useNavigate();
  const save = useServerFn(saveOnboarding);
  const move = useMutation({
    mutationFn: async (next: OnboardingState) => {
      const result = await save({ data: { ...next, done: false } });
      if (!result.ok) throw new Error(result.error);
      client.setQueryData<TesterState>(["tester", "state", userId], (current) => (current ? { ...current, onboarding: next } : current));
    },
  });
  // A verified member has nothing left to do in step 2, whichever device or visit it happened on.
  const step: OnboardingStep = onboarding.step === 2 && tickets.member ? 3 : onboarding.step;
  const arrived = onboarding.step === 2 && tickets.member;
  const { mutate } = move;
  useEffect(() => {
    if (arrived) mutate({ step: 3, skipped: false });
  }, [arrived, mutate]);

  // The connected moment belongs to the visit in which it happened, not to later ones.
  const [celebrating, setCelebrating] = useState(false);
  const celebrated = useRef(false);
  useEffect(() => {
    if (!arrived || celebrated.current) return;
    celebrated.current = true;
    setCelebrating(true);
  }, [arrived]);
  useEffect(() => {
    if (!celebrating) return;
    const timer = setTimeout(() => setCelebrating(false), CELEBRATION_MS);
    return () => clearTimeout(timer);
  }, [celebrating]);

  // Keyboard and screen reader users continue at the new heading; the first view keeps the browser's own focus.
  const title = useRef<HTMLHeadingElement>(null);
  const shown = useRef(step);
  useEffect(() => {
    if (shown.current === step) return;
    shown.current = step;
    window.scrollTo({ top: 0 });
    title.current?.focus({ preventScroll: true });
  }, [step]);

  async function finish() {
    // The last step never sends anyone back here, so a failed save does not hold them up.
    await save({ data: { step: 3, skipped: onboarding.skipped, done: true } }).catch(() => null);
    await navigate({ to: "/account", replace: true });
    client.setQueryData<TesterState>(["tester", "state", userId], (current) => (current ? { ...current, onboarding: null } : current));
  }

  const busy = move.isPending;
  const back = step === 2 ? 1 : step === 3 && !tickets.member ? 2 : null;
  return (
    <WelcomeShell step={step}>
      <div key={step} className="flex flex-1 flex-col animate-in fade-in slide-in-from-bottom-3 duration-500">
        {step === 1 ? (
          <HowItWorks userId={userId} state={state} tickets={tickets} title={title} busy={busy} onContinue={() => move.mutate({ step: tickets.member ? 3 : 2, skipped: false })} />
        ) : step === 2 ? (
          <JoinDiscord userId={userId} tickets={tickets} title={title} busy={busy} onSkip={() => move.mutate({ step: 3, skipped: true })} />
        ) : (
          <Finished userId={userId} tickets={tickets} title={title} celebrating={celebrating} onFinish={() => void finish()} />
        )}
        {move.isError && !arrived ? <div className="mt-4"><Notice tone="error">{move.error.message}</Notice></div> : null}
        {back ? (
          <button type="button" disabled={busy} onClick={() => move.mutate({ step: back, skipped: false })}
            className="mt-4 inline-flex min-h-11 items-center gap-2 self-start rounded-sm text-sm text-muted-foreground hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60">
            <ArrowLeft aria-hidden="true" />Back
          </button>
        ) : null}
      </div>
    </WelcomeShell>
  );
}

type TitleRef = { current: HTMLHeadingElement | null };

/** Stays within thumb reach on a phone while the text above scrolls. */
function Actions({ children }: { children: ReactNode }) {
  return <div className="sticky bottom-0 -mx-5 mt-8 grid gap-2 bg-background px-5 py-4 sm:static sm:mx-0 sm:bg-transparent sm:p-0">{children}</div>;
}

function Row({ icon: Icon, title, children }: { icon: LucideIcon | typeof DiscordIcon; title: string; children: ReactNode }) {
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 py-4">
      <span className="grid size-11 place-items-center rounded-md border border-border bg-card text-primary"><Icon className="size-5" aria-hidden="true" /></span>
      <div>
        <h2 className="font-semibold">{title}</h2>
        <p className="mt-0.5 text-sm text-secondary-text">{children}</p>
      </div>
    </li>
  );
}

function HowItWorks({ userId, state, tickets, title, busy, onContinue }: {
  userId: string; state: TesterState; tickets: TicketProgress; title: TitleRef; busy: boolean; onContinue: () => void;
}) {
  return (
    <>
      <h1 ref={title} tabIndex={-1} className={heading}>Email confirmed.</h1>
      <p className="mt-4 flex items-center gap-3 text-lg">
        <TicketIcon className="h-6 w-auto text-primary" />
        {/* An invited friend can join before this page opens, so the real total is shown. */}
        {tickets.entered ? `You have ${tickets.tickets} ${tickets.tickets === 1 ? "ticket" : "tickets"} in the early beta draw.` : "Your account is ready."}
      </p>
      {tickets.needsName ? (
        <div className="mt-8 rounded-md border border-border bg-card p-5 sm:p-6">
          <h2 className="mb-4 font-semibold">Choose your display name to continue</h2>
          <NameStep userId={userId} issue={state.nameIssue} />
        </div>
      ) : null}
      <ul className="mt-6 divide-y divide-border">
        <Row icon={DiscordIcon} title="Connect or join Discord">{tickets.bonusEnabled ? "Optional. Be in our server for one bonus ticket." : "Optional. Get news and take part in events."}</Row>
        <Row icon={UserPlus} title="Invite friends">Each friend who confirms their email and joins the SIXM Discord adds one ticket.</Row>
        <Row icon={ShieldCheck} title="Winners are drawn">For early beta access: picked at random, then approved by SIXM. A ticket never guarantees an early spot, but everyone gets access to the beta later on.</Row>
      </ul>
      {tickets.needsName ? null : (
        <Actions><button type="button" disabled={busy} onClick={onContinue} className={big}>{busy ? "One moment…" : "Continue"}</button></Actions>
      )}
    </>
  );
}

const BENEFITS = [
  [BadgeCheck, "Get your exclusive SIXM Verified role"],
  [Eye, "Access exclusive sneak peeks"],
  [CalendarDays, "Community events & giveaways"],
  [Vote, "Vote on upcoming features"],
  [Newspaper, "Receive development updates"],
  [MessagesSquare, "Connect directly with the SIXM team"],
] as const;

function JoinDiscord({ userId, tickets, title, busy, onSkip }: { userId: string; tickets: TicketProgress; title: TitleRef; busy: boolean; onSkip: () => void }) {
  return (
    <>
      <h1 ref={title} tabIndex={-1} className={heading}>Join the SIXM community.</h1>
      <p className="mt-4 text-lg text-secondary-text">Be part of SIXM from the very beginning.</p>
      <ul className="mt-6 grid gap-x-6 gap-y-3 sm:grid-cols-2">
        {BENEFITS.map(([Icon, text]) => (
          <li key={text} className="flex items-center gap-3"><Icon className="size-5 text-primary" aria-hidden="true" />{text}</li>
        ))}
      </ul>
      {tickets.bonusEnabled ? (
        <div data-testid="bonus-card" className="mt-6 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-md border border-primary/60 bg-card p-5 ticket-glow">
          <TicketIcon className="h-10 w-auto text-primary" />
          <div>
            <h2 className="display text-2xl text-primary">+1 BONUS TICKET</h2>
            <p className="mt-1 text-sm text-secondary-text">Connect Discord and be in the SIXM server for one more ticket in the early beta draw.</p>
          </div>
        </div>
      ) : null}
      {/* Two choices are too tall to stay fixed over the text on a small phone. */}
      <div className="mt-8 grid gap-2">
        <DiscordJoin userId={userId} returnPath="/welcome" />
        <button type="button" disabled={busy} onClick={onSkip}
          className="min-h-11 justify-self-center rounded-sm px-4 font-medium text-secondary-text hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60">
          Maybe later
        </button>
      </div>
    </>
  );
}

function Finished({ userId, tickets, title, celebrating, onFinish }: { userId: string; tickets: TicketProgress; title: TitleRef; celebrating: boolean; onFinish: () => void }) {
  const { data: discord } = useDiscordState(userId);
  const { outcome, ownTab, busy, error, run } = useDiscordActions(userId, "/welcome");
  const done = [
    ...(tickets.linked ? ["Discord connected"] : []),
    ...(tickets.member ? ["Server membership verified"] : []),
    ...(tickets.member && discord?.role === "verified" ? ["SIXM Verified role unlocked"] : []),
    ...(tickets.bonus ? ["+1 beta ticket earned"] : []),
  ];
  return (
    <>
      <h1 ref={title} tabIndex={-1} aria-live="polite" className={heading}>
        {celebrating ? "You’re connected." : tickets.entered ? "You’re in the draw." : "You’re all set."}
      </h1>
      <p className="mt-4 text-lg text-secondary-text">
        {celebrating ? "Welcome to the SIXM community." : tickets.member ? "We’ll show any selection on your account page." : "You can connect or join Discord later from your account page."}
      </p>
      {tickets.entered ? (
        <p className="mt-6 flex items-center gap-4">
          <TicketIcon className="h-10 w-auto text-primary animate-in zoom-in-50 duration-500" />
          <span className="display text-5xl text-primary" data-testid="ticket-total">{tickets.tickets}</span>
          <span className="text-lg">{tickets.tickets === 1 ? "ticket" : "tickets"}</span>
        </p>
      ) : null}
      {done.length ? (
        <ul aria-label="Completed" className="mt-6 grid gap-3">
          {done.map((text, index) => (
            <li key={text} style={{ animationDelay: `${index * 150}ms` }} className="flex items-center gap-3 animate-in fade-in slide-in-from-left-2 fill-mode-backwards duration-500">
              <span className="grid size-6 place-items-center rounded-full bg-primary text-primary-foreground"><Check aria-hidden="true" /></span>{text}
            </li>
          ))}
          {tickets.member && discord?.role === "pending" ? (
            <li className="flex items-center gap-3 text-muted-foreground"><Clock className="mx-1" aria-hidden="true" />SIXM Verified role is on its way</li>
          ) : null}
        </ul>
      ) : null}
      {tickets.member && discord ? (
        <div className="mt-6 grid gap-3">
          {outcome && outcome !== "connected" ? <DiscordOutcomeNotice outcome={outcome} member /> : null}
          <ChangeDiscord name={discord.name} busy={busy} onChange={() => run("connect")} />
          {ownTab ? <OwnTabNotice path="/welcome" /> : null}
          {error ? <Notice tone="error">{error}</Notice> : null}
        </div>
      ) : tickets.linked ? (
        <div className="mt-6"><DiscordJoin userId={userId} returnPath="/welcome" /></div>
      ) : null}
      <div className="mt-8 rounded-md border border-border bg-card p-5"><InviteLink code={tickets.code} quiet /></div>
      <Actions><button type="button" onClick={onFinish} className={big}>Go to my account</button></Actions>
    </>
  );
}
