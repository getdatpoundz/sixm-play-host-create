import { Check, Copy, Share2 } from "lucide-react";
import { useState } from "react";

import { outlineButton, primaryButton } from "@/components/marketplace/styles";
import { REFERRAL_MILESTONES, inviteLink, milestoneProgress, type TicketProgress } from "@/lib/tester";
import { TicketIcon } from "@/components/tester/TicketIcon";
import { cn } from "@/lib/utils";

const plural = (count: number, one: string, many: string) => `${count.toLocaleString("en-GB")} ${count === 1 ? one : many}`;

/** The total and where each ticket comes from. */
export function TicketTotal({ progress }: { progress: TicketProgress }) {
  const rows = [
    ["Your signup", 1],
    ...(progress.bonusEnabled ? [["Profile completion", progress.bonus] as const] : []),
    ["Qualified referrals", progress.qualified],
  ] as const;
  return (
    <section aria-labelledby="tickets-title" className="grid items-center gap-6 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-10">
      <div>
        <h2 id="tickets-title" className="font-semibold">Your tickets</h2>
        <p className="mt-1 text-sm text-secondary-text sm:max-w-44">For early beta access — everyone gets beta access later.</p>
        <p className="mt-2 flex items-center gap-3">
          <TicketIcon className="h-8 w-auto text-primary" />
          <span className="display text-6xl leading-none text-primary" data-testid="ticket-total">{progress.tickets.toLocaleString("en-GB")}</span>
        </p>
      </div>
      <dl data-testid="ticket-breakdown" className="text-sm">
        {rows.map(([label, count]) => (
          <div key={label} className="flex justify-between gap-4 py-1.5">
            <dt className="text-secondary-text">{label}</dt>
            <dd className={count ? "font-semibold" : "text-muted-foreground"}>{count ? `+${count.toLocaleString("en-GB")}` : "0"}</dd>
          </div>
        ))}
        <div className="mt-1 flex justify-between gap-4 border-t border-border pt-2.5 font-semibold">
          <dt>Total</dt>
          <dd>{progress.tickets.toLocaleString("en-GB")}</dd>
        </div>
      </dl>
    </section>
  );
}

/** Personal link, who counts, who does not yet, and the next goal. */
export function Referrals({ progress }: { progress: TicketProgress }) {
  const waiting = progress.awaitingDiscord + progress.awaitingEmail;
  return (
    <section aria-labelledby="invite-title" className="grid gap-6">
      <div>
        <h2 id="invite-title" className="font-semibold">Invite friends</h2>
        <p className="mt-1 text-sm text-secondary-text">Each friend who confirms their email and joins the SIXM Discord adds one ticket.</p>
      </div>
      <InviteLink code={progress.code} />
      <dl className="grid grid-cols-3 gap-3 text-sm">
        {([["Qualified", progress.qualified], ["Waiting", waiting], ["Tickets earned", progress.qualified]] as const).map(([label, count]) => (
          <div key={label}>
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="mt-1 text-2xl font-semibold">{count.toLocaleString("en-GB")}</dd>
          </div>
        ))}
      </dl>
      <Pending progress={progress} />
      <Milestones qualified={progress.qualified} />
    </section>
  );
}

/** The draw rules, closed until someone wants them. */
export function DrawRules({ bonus }: { bonus: boolean }) {
  return (
    <details className="border-t border-border pt-5">
      <summary className="cursor-pointer font-medium hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring">
        How the draw works
      </summary>
      <ul className="mt-3 grid list-disc gap-2 pl-5 text-sm text-secondary-text marker:text-primary">
        <li>The draw is only for early beta access. The beta opens for everyone later on.</li>
        <li>Every account with a confirmed email has one ticket. Discord is optional.</li>
        {bonus ? <li>Connecting Discord on this page and being in the SIXM server adds one bonus ticket, once per account.</li> : null}
        <li>Each person who signs up through your link, confirms their email and joins the SIXM Discord adds one ticket. There is no limit.</li>
        <li>Winners are picked at random. More tickets mean better chances, never a guaranteed early spot.</li>
        <li>The SIXM team makes the final decision. Approved testers receive an alpha build.</li>
      </ul>
    </details>
  );
}

/** quiet: another button on the page is the main action. */
export function InviteLink({ code, quiet = false }: { code: string; quiet?: boolean }) {
  const link = inviteLink(code);
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }
  async function share() {
    try {
      await navigator.share({ title: "SIXM", text: "Create your SIXM account through my link and get your own ticket in the early beta draw.", url: link });
    } catch {
      // Closing the share sheet is not an error; the link stays on the page.
    }
  }

  return (
    <div className="grid gap-3">
      <label htmlFor="invite-link" className="text-sm text-secondary-text">
        Your invite link
      </label>
      <input
        id="invite-link"
        readOnly
        value={link}
        onFocus={(event) => event.currentTarget.select()}
        className="h-12 min-w-0 border border-input bg-background px-4 font-mono text-sm text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
      />
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => void copy()} className={cn(quiet ? outlineButton : primaryButton, "flex-1")}>
          {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
          {copied ? "Copied" : "Copy link"}
        </button>
        {typeof navigator !== "undefined" && "share" in navigator ? (
          <button type="button" onClick={() => void share()} className={cn(outlineButton, "flex-1")}>
            <Share2 className="h-4 w-4" aria-hidden="true" />
            Share
          </button>
        ) : null}
      </div>
      {failed ? <p role="status" className="text-sm text-muted-foreground">Copying did not work here. Select the link and copy it yourself.</p> : null}
    </div>
  );
}

function Milestones({ qualified }: { qualified: number }) {
  const { next, left, percent } = milestoneProgress(qualified);
  return (
    <div className="grid gap-3">
      <h3 className="font-semibold">Invite milestones</h3>
      <progress aria-label="Progress to next invite milestone" value={percent} max={100} className="h-2 w-full overflow-hidden rounded-full [&::-webkit-progress-bar]:bg-surface [&::-webkit-progress-value]:bg-primary [&::-moz-progress-bar]:bg-primary" />
      <ol aria-label="Invite milestones" className="flex justify-between gap-2 text-xs">
        {REFERRAL_MILESTONES.map((goal) => <li key={goal} className={qualified >= goal ? "font-semibold text-primary" : "text-muted-foreground"}>{goal}<span className="sr-only"> invites{qualified >= goal ? " (reached)" : ""}</span></li>)}
      </ol>
      <p className="text-sm text-muted-foreground" data-testid="milestone-status">
        {next
          ? `Next goal: ${plural(next, "invite", "invites")}. ${left.toLocaleString("en-GB")} to go.`
          : "All goals reached. Every new invite still adds one ticket."}
      </p>
    </div>
  );
}

function Pending({ progress }: { progress: TicketProgress }) {
  if (!progress.awaitingDiscord && !progress.awaitingEmail) return null;
  return (
    <div className="text-sm" data-testid="pending-referrals">
      <ul className="grid gap-1 text-muted-foreground">
        {progress.awaitingEmail ? <li>{plural(progress.awaitingEmail, "signup needs", "signups need")} to confirm their email.</li> : null}
        {progress.awaitingDiscord ? <li>{plural(progress.awaitingDiscord, "signup needs", "signups need")} to join the SIXM Discord.</li> : null}
      </ul>
    </div>
  );
}
