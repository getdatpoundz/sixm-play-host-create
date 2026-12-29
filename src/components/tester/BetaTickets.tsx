import { Check, Copy, Share2 } from "lucide-react";
import { useState } from "react";

import { outlineButton, primaryButton } from "@/components/marketplace/styles";
import { inviteLink, milestoneProgress, type TicketProgress } from "@/lib/tester";
import { cn } from "@/lib/utils";

const plural = (count: number, one: string, many: string) => `${count.toLocaleString("en-GB")} ${count === 1 ? one : many}`;

/** Ticket total, personal link, next goal and signups that do not count yet. */
export function BetaTickets({ progress }: { progress: TicketProgress }) {
  return (
    <section aria-label="Your tickets" className="grid min-w-0 gap-5">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-md border border-border bg-surface p-4">
        <span className="display text-6xl leading-none text-primary" data-testid="ticket-total">{progress.tickets.toLocaleString("en-GB")}</span>
        <div>
          <p className="font-semibold">{progress.tickets === 1 ? "ticket" : "tickets"} in the draw</p>
          <p className="mt-1 text-sm text-muted-foreground" data-testid="ticket-breakdown">
            {progress.complete ? 1 : 0} for your signup + {progress.qualified.toLocaleString("en-GB")} from invites
          </p>
        </div>
      </div>
      <InviteLink code={progress.code} qualified={progress.qualified} />
      <Pending progress={progress} />
    </section>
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

function InviteLink({ code, qualified }: { code: string; qualified: number }) {
  const { next, left } = milestoneProgress(qualified);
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
    <div className="grid min-w-0 gap-3">
      <label htmlFor="invite-link" className="font-semibold">
        Your invite link
      </label>
      <p className="text-sm text-secondary-text">Earn one extra ticket for each friend who finishes signup through your link.</p>
      <input
        id="invite-link"
        readOnly
        value={link}
        onFocus={(event) => event.currentTarget.select()}
        className="h-12 min-w-0 rounded-md border border-input bg-background px-3 font-mono text-xs text-ellipsis text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
      />
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => void copy()} className={cn(primaryButton, "flex-1 px-2 whitespace-nowrap sm:px-5")}>
          {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
          {copied ? "Copied" : "Copy link"}
        </button>
        {typeof navigator !== "undefined" && "share" in navigator ? (
          <button type="button" onClick={() => void share()} className={cn(outlineButton, "flex-1 px-2 sm:px-5")}>
            <Share2 className="h-4 w-4" aria-hidden="true" />
            Share
          </button>
        ) : null}
      </div>
      {failed ? <p role="status" className="text-sm text-muted-foreground">Copying did not work here. Select the link and copy it yourself.</p> : null}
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
