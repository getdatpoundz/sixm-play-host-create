import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";

import { NameField, SubmitButton } from "@/components/account/Fields";
import { profileKey } from "@/components/account/useProfile";
import { nameProblem } from "@/lib/profile";
import { saveProfileName } from "@/lib/profile.functions";
import type { TesterState } from "@/lib/tester";

/** A new name when the one from signup could not be saved, usually because someone else took it first. */
export function NameStep({ userId, issue }: { userId: string; issue: TesterState["nameIssue"] }) {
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
