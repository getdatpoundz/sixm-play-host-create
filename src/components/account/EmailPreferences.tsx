import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useId } from "react";

import { getNewsPreference, setNewsPreference } from "@/lib/account-mail.functions";

export function EmailPreferences({ userId }: { userId: string }) {
  const hint = useId();
  const client = useQueryClient();
  const read = useServerFn(getNewsPreference);
  const write = useServerFn(setNewsPreference);
  const queryKey = ["account", "news", userId];
  const preference = useQuery({ queryKey, queryFn: () => read(), retry: false });
  const change = useMutation({
    mutationFn: (subscribed: boolean) => write({ data: subscribed }),
    onMutate: () => client.cancelQueries({ queryKey }),
    onSuccess: (subscribed) => client.setQueryData(queryKey, subscribed),
  });

  if (preference.data === null) {
    return (
      <p className="text-sm text-muted-foreground">
        Email preferences are available on joinsixm.com.
      </p>
    );
  }

  return (
    <div className="grid gap-2 border-t border-border pt-6">
      <label className="flex items-center gap-3 font-semibold">
        <input
          type="checkbox"
          checked={preference.data === true}
          disabled={!preference.isSuccess || change.isPending}
          aria-describedby={hint}
          onChange={(event) => change.mutate(event.currentTarget.checked)}
          className="size-5 shrink-0 accent-primary focus-visible:ring-2 focus-visible:ring-ring"
        />
        Email me SIXM news and event updates
      </label>
      <p id={hint} className="text-sm text-muted-foreground">
        Optional. Uncheck to unsubscribe. You’ll still get account confirmations and password
        resets.
      </p>
      {preference.isError ? (
        <p role="alert" className="text-sm">
          Couldn’t load your email setting.{" "}
          <button type="button" className="underline" onClick={() => void preference.refetch()}>
            Reload email preferences
          </button>
        </p>
      ) : change.isError ? (
        <p role="alert" className="text-sm">
          Couldn’t save your email setting. Please try again.
        </p>
      ) : (
        <span role="status" className="text-sm text-muted-foreground">
          {change.isPending
            ? "Saving…"
            : change.isSuccess && change.data === preference.data
              ? change.data
                ? "Subscribed."
                : "Unsubscribed."
              : null}
        </span>
      )}
    </div>
  );
}
