import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";

import { DiscordConnection } from "@/components/account/DiscordConnection";
import { NameField, SubmitButton } from "@/components/account/Fields";
import { profileKey } from "@/components/account/useProfile";
import { nameProblem } from "@/lib/profile";
import { saveProfileName } from "@/lib/profile.functions";
import type { TesterState, TicketProgress } from "@/lib/tester";
import { cn } from "@/lib/utils";

/** The signup as three steps; only the first unfinished one is open. */
export function SignupSteps({ userId, tickets, nameIssue }: { userId: string; tickets: TicketProgress; nameIssue: TesterState["nameIssue"] }) {
  const current = tickets.needsName ? "name" : tickets.needsDiscord ? "discord" : null;
  return (
    <ol className="divide-y divide-border border-y border-border">
      <Step number={1} title="Confirm your email" done />
      <Step number={2} title="Choose a display name" done={!tickets.needsName}>
        {current === "name" ? <NameStep userId={userId} issue={nameIssue ?? null} /> : null}
      </Step>
      <Step number={3} title="Join and connect Discord" done={!tickets.needsDiscord}>
        {current === "discord" ? <DiscordConnection userId={userId} returnPath="/account" /> : null}
      </Step>
    </ol>
  );
}

function Step({ number, title, done, children }: { number: number; title: string; done: boolean; children?: ReactNode }) {
  return (
    <li className="py-5" aria-current={children ? "step" : undefined}>
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "grid size-7 shrink-0 place-items-center rounded-full border text-sm font-semibold",
            done ? "border-primary bg-primary text-primary-foreground" : children ? "border-primary text-primary" : "border-border text-muted-foreground",
          )}
        >
          {done ? <Check className="size-4" aria-hidden="true" /> : number}
        </span>
        <h3 className={cn("font-semibold", !done && !children && "text-muted-foreground")}>
          {title}
          {done ? <span className="sr-only"> (done)</span> : null}
        </h3>
      </div>
      {children ? <div className="mt-4 sm:pl-10">{children}</div> : null}
    </li>
  );
}

function NameStep({ userId, issue }: { userId: string; issue: { name: string; error: string } | null }) {
  const client = useQueryClient();
  const save = useServerFn(saveProfileName);
  const [name, setName] = useState(issue?.name ?? "");
  const [error, setError] = useState<string | null>(issue?.error ?? null);
  const mutation = useMutation({
    mutationFn: (value: string) => save({ data: { name: value } }),
    onSuccess: async (result) => {
      if (!result.ok) return setError(result.error);
      await Promise.all([
        client.invalidateQueries({ queryKey: profileKey(userId) }),
        client.invalidateQueries({ queryKey: ["tester"] }),
      ]);
    },
    onError: () => setError("Your name could not be saved. Please try again."),
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    const problem = nameProblem(name.trim());
    setError(problem);
    if (!problem) mutation.mutate(name.trim());
  }

  return (
    <form onSubmit={submit} className="grid gap-4" noValidate>
      <NameField
        id="step-name"
        value={name}
        onChange={(value) => {
          setName(value);
          setError(null);
        }}
        error={error}
      />
      <SubmitButton busy={mutation.isPending}>Save name</SubmitButton>
    </form>
  );
}
