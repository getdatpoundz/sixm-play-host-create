import { Check, Copy, Share2 } from "lucide-react";
import { useState } from "react";

import { outlineButton, primaryButton } from "@/components/marketplace/styles";
import { REFERRAL_MILESTONES, inviteLink, milestoneProgress, type TicketProgress } from "@/lib/tester";
import { cn } from "@/lib/utils";

const plural = (count: number, one: string, many: string) => `${count.toLocaleString("en-GB")} ${count === 1 ? one : many}`;

/** Ticket total, personal link, next goal and signups that do not count yet. */
export function BetaTickets({ progress }: { progress: TicketProgress }) {
  return (
    <div className="grid gap-6">
      <div className="flex items-center gap-5 rounded-md border border-border bg-surface p-5">
        <span className="display text-6xl leading-none text-primary" data-testid="ticket-total">{progress.tickets.toLocaleString("en-GB")}</span>
        <div>
          <p className="font-semibold">{progress.tickets === 1 ? "ticket" : "tickets"} in the draw</p>
          <p className="mt-1 text-sm text-muted-foreground" data-testid="ticket-breakdown">
            {progress.complete
              ? `1 for your signup + ${progress.qualified.toLocaleString("en-GB")} from invites`
              : `Your tickets count once your signup is complete.${progress.qualified ? ` ${plural(progress.qualified, "invite is", "invites are")} saved.` : ""}`}
          </p>
        </div>
      </div>
      <InviteLink code={progress.code} />
      {progress.complete ? <Milestones qualified={progress.qualified} /> : null}
      <Pending progress={progress} />
    </div>
  );
}

/** The draw rules, closed until someone wants them. */
export function DrawRules() {
  return (
    <details className="border-t border-border pt-5">
      <summary className="cursor-pointer font-medium hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring">
        How the draw works
      </summary>
      <ul className="mt-3 grid list-disc gap-2 pl-5 text-sm text-secondary-text marker:text-primary">
        <li>A completed signup is one ticket: confirmed email, display name and Discord membership.</li>
        <li>Each person who completes these steps through your link adds one ticket. There is no limit.</li>
        <li>Winners are picked at random. More tickets mean better chances, never a guaranteed place.</li>
        <li>The SIXM team makes the final decision. Approved testers receive an alpha build.</li>
      </ul>
    </details>
  );
}

function InviteLink({ code }: { code: string }) {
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
      await navigator.share({ title: "SIXM", text: "Create your SIXM account through my link and get your own ticket in the beta draw.", url: link });
    } catch {
      // Closing the share sheet is not an error; the link stays on the page.
    }
  }

  return (
    <div className="grid gap-3">
      <label htmlFor="invite-link" className="font-semibold">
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
        <button type="button" onClick={() => void copy()} className={cn(primaryButton, "flex-1")}>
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
    <div className="border-t border-border pt-5 text-sm" data-testid="pending-referrals">
      <h3 className="font-semibold">Not counted yet</h3>
      <ul className="mt-2 grid gap-1 text-muted-foreground">
        {progress.awaitingEmail ? <li>{plural(progress.awaitingEmail, "signup needs", "signups need")} to confirm their email.</li> : null}
        {progress.awaitingDiscord ? <li>{plural(progress.awaitingDiscord, "signup needs", "signups need")} to connect Discord and join the SIXM server.</li> : null}
      </ul>
    </div>
  );
}
