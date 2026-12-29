import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Ticket } from "lucide-react";
import { useState } from "react";

import { Notice } from "@/components/account/Fields";
import { fieldClass, labelClass, outlineButton, primaryButton } from "@/components/marketplace/styles";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { formatDate } from "@/lib/marketplace";
import { DRAW_MAX_WINNERS, parseWinnerCount, selectionStatus, type BetaDraw as Draw } from "@/lib/tester-draw";
import { getBetaDraw, refreshBetaDraw, runBetaDraw } from "@/lib/tester.functions";
import { cn } from "@/lib/utils";

const number = (value: number) => value.toLocaleString("en-GB");
const people = (count: number) => (count === 1 ? "1 person" : `${number(count)} people`);

/** Admin-only: the one place a beta draw can be started. Opening it draws nothing. */
export function BetaDraw() {
  const client = useQueryClient();
  const load = useServerFn(getBetaDraw);
  const refresh = useServerFn(refreshBetaDraw);
  const run = useServerFn(runBetaDraw);
  const { data, isError, refetch } = useQuery({ queryKey: ["admin", "beta-draw"], queryFn: () => load() });
  const [text, setText] = useState("1");
  const [progress, setProgress] = useState<number | null>(null);
  // One request ID per confirmation: a retry after a lost answer returns the same draw.
  const [asking, setAsking] = useState<{ winners: number; requestId: string; entrants: number; tickets: number; unanswered: number } | null>(null);
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [failure, setFailure] = useState<string | null>(null);

  const prepare = useMutation({
    mutationFn: async (winners: number) => {
      let checked = 0;
      let unanswered = 0;
      for (;;) {
        const batch = await refresh();
        if (!batch.ok) throw new Error(batch.error);
        if (!batch.checked) break;
        checked += batch.checked;
        unanswered += batch.unanswered;
        setProgress(checked);
      }
      const { data: latest } = await refetch({ throwOnError: true });
      if (!latest) throw new Error("The draw could not be prepared. Try again.");
      if (winners > latest.entrants) throw new Error("There are fewer eligible entrants than people to select.");
      return { winners, requestId: crypto.randomUUID(), entrants: latest.entrants, tickets: latest.tickets, unanswered };
    },
    onMutate: () => setMessage(null),
    onSuccess: (ready) => {
      setFailure(null);
      setAsking(ready);
    },
    onError: (error) => setMessage({ tone: "error", text: error instanceof Error ? error.message : "The draw could not be prepared. Try again." }),
    onSettled: () => setProgress(null),
  });

  const draw = useMutation({
    mutationFn: async (input: { winners: number; requestId: string }) => {
      const result = await run({ data: input });
      if (!result.ok) throw new Error(result.error);
      return result.draw;
    },
    onMutate: () => setFailure(null),
    onSuccess: async (result) => {
      setAsking(null);
      setMessage({ tone: "success", text: `Draw complete: ${people(result.winners.length)} selected from ${number(result.entrants)} entrants. Approve or deny each account below.` });
      await client.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: (error) => setFailure(error instanceof Error ? error.message : "The draw could not be completed. Try again."),
  });

  const winners = parseWinnerCount(text, data?.entrants ?? 0);
  return (
    <section aria-labelledby="beta-draw-heading" className="grid gap-5">
      <div>
        <h2 id="beta-draw-heading" className="display text-4xl">
          Beta draw (admin)
        </h2>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          Selects accounts at random, weighted by tickets: one for a confirmed signup plus one per qualified referral.
          Being selected gives no access. You still approve or deny each account.
        </p>
      </div>
      <div className="grid gap-5 border border-border bg-card p-5 sm:p-6">
        {isError ? (
          <Notice tone="error">The draw could not load. Reload the page to try again.</Notice>
        ) : (
          <>
            <dl className="grid grid-cols-2 gap-3 sm:max-w-md">
              <div>
                <dt className="eyebrow text-xs text-muted-foreground">Eligible entrants</dt>
                <dd className="display mt-1 text-4xl" data-testid="draw-entrants">{data ? number(data.entrants) : "…"}</dd>
              </div>
              <div>
                <dt className="eyebrow text-xs text-muted-foreground">Tickets</dt>
                <dd className="display mt-1 text-4xl text-primary" data-testid="draw-tickets">{data ? number(data.tickets) : "…"}</dd>
              </div>
            </dl>
            <p className="max-w-2xl text-sm text-muted-foreground">
              Admins, suspended accounts, accounts with a beta decision and anyone already selected are left out.
              {data?.checks_due ? ` ${number(data.checks_due)} older ${data.checks_due === 1 ? "referral is" : "referrals are"} checked with Discord again before the draw.` : ""}
            </p>
            <form
              className="grid gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                if (winners) prepare.mutate(winners);
              }}
            >
              <label htmlFor="draw-winners" className={labelClass}>
                People to select
              </label>
              <div className="flex flex-wrap gap-3">
                <Input
                  id="draw-winners"
                  inputMode="numeric"
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  aria-describedby="draw-winners-hint"
                  className={cn(fieldClass, "h-12 w-24")}
                />
                <button type="submit" disabled={!winners || prepare.isPending} className={primaryButton}>
                  {prepare.isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Ticket className="h-4 w-4" aria-hidden="true" />}
                  {prepare.isPending ? "Preparing" : "Prepare draw"} (admin)
                </button>
              </div>
              <p id="draw-winners-hint" role="status" className="text-sm text-muted-foreground">
                {progress ? `${number(progress)} referrals checked…` : `Up to ${DRAW_MAX_WINNERS} per draw. You confirm before anything is drawn.`}
              </p>
            </form>
          </>
        )}
        {message ? <Notice tone={message.tone}>{message.text}</Notice> : null}
      </div>

      {data?.draws.length ? (
        <div className="grid gap-3">
          <h3 className="display text-2xl">Latest draws (admin)</h3>
          {data.draws.map((item) => <DrawRecord key={item.id} draw={item} />)}
        </div>
      ) : data ? (
        <p className="border border-border bg-surface p-5 text-muted-foreground">No draw has been run yet.</p>
      ) : null}

      <AlertDialog open={asking !== null} onOpenChange={(open) => (open || draw.isPending ? undefined : setAsking(null))}>
        <AlertDialogContent className="rounded-md border-border bg-card">
          {asking ? (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle className="display text-3xl">Draw {people(asking.winners)} now?</AlertDialogTitle>
                <AlertDialogDescription>
                  <span className="block font-medium text-foreground">
                    {number(asking.entrants)} entrants · {number(asking.tickets)} tickets
                  </span>
                  <span className="mt-2 block">
                    The selection is final and recorded with your account. Selected accounts cannot be drawn again. Nobody gets access or a message until you decide.
                  </span>
                  {asking.unanswered ? (
                    <span className="mt-2 block">
                      Discord did not answer for {number(asking.unanswered)} {asking.unanswered === 1 ? "referral" : "referrals"}; the last verified result is used.
                    </span>
                  ) : null}
                </AlertDialogDescription>
              </AlertDialogHeader>
              {failure ? <Notice tone="error">{failure}</Notice> : null}
              <AlertDialogFooter>
                <AlertDialogCancel
                  disabled={draw.isPending}
                  className={cn(outlineButton, "mt-0 h-auto rounded-md px-3 py-2 text-xs")}
                >
                  Cancel
                </AlertDialogCancel>
                <button
                  type="button"
                  disabled={draw.isPending}
                  className={cn(primaryButton, "px-3 py-2 text-xs")}
                  onClick={() => draw.mutate({ winners: asking.winners, requestId: asking.requestId })}
                >
                  {draw.isPending ? "Drawing…" : "Run the draw"} (admin)
                </button>
              </AlertDialogFooter>
            </>
          ) : null}
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

function DrawRecord({ draw }: { draw: Draw }) {
  return (
    <details className="border border-border bg-card">
      <summary className="cursor-pointer px-5 py-4 text-sm focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring">
        <span className="font-medium">{formatDate(draw.created_at)}</span>
        <span className="text-muted-foreground">
          {" "}· {people(draw.winners.length)} from {number(draw.entrants)} entrants and {number(draw.tickets)} tickets · run by <span className="break-all">{draw.admin}</span>
        </span>
      </summary>
      <ol className="divide-y divide-border border-t border-border">
        {draw.winners.map((winner) => (
          <li key={winner.user_id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 px-5 py-3 text-sm">
            {winner.email ? (
              <Link to="/admin" search={{ q: winner.email }} hash="accounts-heading" className="min-w-0 font-medium break-all underline underline-offset-4 hover:text-primary">
                {winner.email}
              </Link>
            ) : (
              <span className="font-mono text-xs break-all text-muted-foreground">{winner.user_id}</span>
            )}
            <span className="font-mono text-xs text-muted-foreground">
              {number(winner.tickets)} {winner.tickets === 1 ? "ticket" : "tickets"} · drew no. {number(winner.ticket_number)} of {number(winner.round_tickets)} · {selectionStatus(winner.status, winner.email)}
            </span>
          </li>
        ))}
      </ol>
    </details>
  );
}
