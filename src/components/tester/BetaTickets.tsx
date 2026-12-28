import { Check, Copy, Share2 } from "lucide-react";
import { useState } from "react";

import { outlineButton, primaryButton } from "@/components/marketplace/styles";
import { REFERRAL_MILESTONES, inviteLink, milestoneProgress, type TicketProgress } from "@/lib/tester";
import { cn } from "@/lib/utils";

const plural = (count: number, one: string, many: string) => `${count.toLocaleString("en-GB")} ${count === 1 ? one : many}`;

/** Total, breakdown, personal link, milestones, pending signups and the rules, for one account. */
export function BetaTickets({ progress }: { progress: TicketProgress }) {
  return (
    <div className="grid gap-6">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-5 border border-primary/50 bg-surface p-5">
        <p className="grid justify-items-center">
          <span className="display text-6xl leading-none text-primary" data-testid="ticket-total">{progress.tickets.toLocaleString("en-GB")}</span>
          <span className="eyebrow mt-1 text-xs text-muted-foreground">{progress.tickets === 1 ? "Ticket" : "Tickets"}</span>
        </p>
        <dl className="grid gap-2 border-l border-border pl-5 text-sm" data-testid="ticket-breakdown">
          <div className="flex justify-between gap-3">
            <dt className="text-foreground/80">Your signup</dt>
            <dd className="font-mono">1</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-foreground/80">Qualified referrals</dt>
            <dd className="font-mono">+{progress.qualified.toLocaleString("en-GB")}</dd>
          </div>
        </dl>
      </div>
      <InviteLink code={progress.code} />
      <Milestones qualified={progress.qualified} />
      <Pending progress={progress} />
      <div>
        <h3 className="eyebrow text-xs text-foreground/80">How it works</h3>
        <ul className="mt-2 grid list-disc gap-1.5 pl-5 text-sm text-muted-foreground marker:text-primary">
          <li>A confirmed SIXM account is one ticket. You do not need to invite anyone.</li>
          <li>Each new account created through your link adds one ticket once its email and SIXM Discord membership are verified. There is no limit.</li>
          <li>Winners are picked at random. More tickets mean better chances, never a guaranteed place.</li>
          <li>The SIXM team makes the final decision on access for everyone who is selected.</li>
        </ul>
      </div>
    </div>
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
    <div className="grid gap-2">
      <label htmlFor="invite-link" className="eyebrow text-xs text-foreground/80">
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
    <div>
      <h3 className="eyebrow text-xs text-foreground/80">Referral milestones</h3>
      <ol className="mt-3 grid grid-cols-6 gap-1.5" aria-label="Qualified referral milestones">
        {REFERRAL_MILESTONES.map((goal) => {
          const done = qualified >= goal;
          return (
            <li
              key={goal}
              className={cn(
                "grid h-16 place-content-center justify-items-center gap-1 border",
                done ? "border-primary bg-primary text-primary-foreground" : goal === next ? "border-primary text-foreground" : "border-border text-muted-foreground",
              )}
            >
              <span className="display text-2xl leading-none">{goal}</span>
              {done ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <span className="h-3.5" aria-hidden="true" />}
              <span className="sr-only">{done ? "reached" : goal === next ? "next goal" : "not reached yet"}</span>
            </li>
          );
        })}
      </ol>
      {next ? <div className="mt-1.5 h-1 bg-border" aria-hidden="true"><div className="h-full bg-primary" style={{ width: `${percent}%` }} /></div> : null}
      <p className="mt-2 text-sm text-muted-foreground" data-testid="milestone-status">
        {next
          ? `Next goal: ${plural(next, "qualified referral", "qualified referrals")}. ${left.toLocaleString("en-GB")} to go.`
          : "All milestones reached. Every new qualified referral still adds one ticket."}
      </p>
    </div>
  );
}

function Pending({ progress }: { progress: TicketProgress }) {
  if (!progress.awaitingDiscord && !progress.awaitingEmail) return null;
  return (
    <div className="border border-border p-4 text-sm" data-testid="pending-referrals">
      <h3 className="eyebrow text-xs text-foreground/80">Not counted yet</h3>
      <ul className="mt-2 grid gap-1 text-muted-foreground">
        {progress.awaitingEmail ? <li>{plural(progress.awaitingEmail, "signup needs", "signups need")} to confirm their email.</li> : null}
        {progress.awaitingDiscord ? <li>{plural(progress.awaitingDiscord, "signup needs", "signups need")} to connect Discord and join the SIXM server.</li> : null}
      </ul>
      <p className="mt-2 text-muted-foreground">Your current tickets are not affected.</p>
    </div>
  );
}
