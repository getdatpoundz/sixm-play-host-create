import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";

import { Notice } from "@/components/account/Fields";
import { outlineButton, primaryButton } from "@/components/marketplace/styles";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { formatDate } from "@/lib/marketplace";
import { getBetaDraw, startSignupRules } from "@/lib/tester.functions";
import { cn } from "@/lib/utils";

/** Admin-only, once: from this moment new accounts need a name and Discord membership for their ticket. */
export function SignupRules() {
  const client = useQueryClient();
  const load = useServerFn(getBetaDraw);
  const start = useServerFn(startSignupRules);
  const { data } = useQuery({ queryKey: ["admin", "beta-draw"], queryFn: () => load() });
  const [asking, setAsking] = useState(false);
  const change = useMutation({
    mutationFn: () => start(),
    onSuccess: async (result) => {
      if (!result.ok) return;
      await client.invalidateQueries({ queryKey: ["admin"] });
      setAsking(false);
    },
  });
  const failure = change.data && !change.data.ok ? change.data.error : change.isError ? "The rules could not be started. Try again." : null;

  return (
    <section aria-labelledby="signup-rules">
      <h2 id="signup-rules" className="display text-4xl">New signup rules (Admin)</h2>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        New accounts need a display name and membership in the SIXM Discord to get their ticket. Accounts created before the start keep theirs.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-md border border-border bg-card p-5">
        <p className={cn("font-medium", data?.rules_started_at && "text-primary")}>
          {!data ? "Checking…" : data.rules_started_at ? `Started ${formatDate(data.rules_started_at)}` : "Not started. Publish the site first."}
        </p>
        {data && !data.rules_started_at ? (
          <button type="button" className={primaryButton} onClick={() => { change.reset(); setAsking(true); }}>
            Start new signup rules (Admin)
          </button>
        ) : null}
      </div>
      <AlertDialog open={asking} onOpenChange={(open) => (open || change.isPending ? undefined : setAsking(false))}>
        <AlertDialogContent className="rounded-md border-border bg-card">
          <AlertDialogHeader>
            <AlertDialogTitle className="display text-3xl">Start the new signup rules?</AlertDialogTitle>
            <AlertDialogDescription>
              Only start after publishing the new signup page. This applies to every account created from now on and cannot be undone here.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {failure ? <Notice tone="error">{failure}</Notice> : null}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={change.isPending} className={cn(outlineButton, "mt-0 h-auto px-4 py-2")}>Cancel</AlertDialogCancel>
            <button type="button" disabled={change.isPending} className={cn(primaryButton, "px-4 py-2")} onClick={() => change.mutate()}>
              {change.isPending ? "Starting…" : "Start now"}
            </button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
