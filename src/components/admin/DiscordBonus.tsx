import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { Notice } from "@/components/account/Fields";
import { outlineButton } from "@/components/marketplace/styles";
import { getBetaDraw, setDiscordBonus } from "@/lib/tester.functions";
import { cn } from "@/lib/utils";

const ROLE_PROBLEMS: Record<string, string> = {
  forbidden: "The bot may not manage the role. Give it Manage Roles and place SIXM Verified below the bot’s own role.",
  role_missing: "The SIXM Verified role was not found in the server.",
  role_unsafe: "The role has permissions of its own, so SIXM does not hand it out. Remove its permissions in Discord.",
};

/** Admin-only: one switch for the extra ticket. Connecting Discord works the same either way. */
export function DiscordBonus() {
  const client = useQueryClient();
  const load = useServerFn(getBetaDraw);
  const save = useServerFn(setDiscordBonus);
  const { data, isError } = useQuery({ queryKey: ["admin", "beta-draw"], queryFn: () => load() });
  const change = useMutation({
    mutationFn: async (enabled: boolean) => {
      const result = await save({ data: { enabled } });
      if (!result.ok) throw new Error(result.error);
      await Promise.all([client.invalidateQueries({ queryKey: ["admin"] }), client.invalidateQueries({ queryKey: ["tester"] })]);
    },
  });
  const on = data?.bonus_enabled ?? false;

  return (
    <section aria-labelledby="discord-bonus">
      <h2 id="discord-bonus" className="display text-4xl">Discord bonus ticket (Admin)</h2>
      <p id="discord-bonus-text" className="mt-2 max-w-2xl text-muted-foreground">
        One extra ticket for each account with a connected Discord that is a verified member of the server.
        Turning it off removes the extra ticket and every mention of it. Connections stay.
      </p>
      <div className="mt-6 grid gap-4 border border-border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className={cn("font-medium", on && "text-primary")} role="status">
            {isError ? "Could not be loaded. Reload the page." : !data ? "Checking…" : on ? "On" : "Off"}
          </p>
          {data ? (
            <button type="button" role="switch" aria-checked={on} aria-labelledby="discord-bonus" aria-describedby="discord-bonus-text"
              disabled={change.isPending} className={outlineButton} onClick={() => change.mutate(!on)}>
              {change.isPending ? "Saving…" : on ? "Turn off" : "Turn on"}
            </button>
          ) : null}
        </div>
        {change.isError ? <Notice tone="error">{change.error.message}</Notice> : null}
        {data?.roles_pending ? (
          <p className="text-sm text-muted-foreground">
            SIXM Verified: {data.roles_pending.toLocaleString("en-GB")} role {data.roles_pending === 1 ? "change is" : "changes are"} waiting for Discord.
            {data.role_error && ROLE_PROBLEMS[data.role_error] ? ` ${ROLE_PROBLEMS[data.role_error]}` : ""}
          </p>
        ) : null}
      </div>
    </section>
  );
}
