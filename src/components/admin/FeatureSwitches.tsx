import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";

import { Notice } from "@/components/account/Fields";
import { featuresKey, useFeatures } from "@/components/features/useFeatures";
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
import { FEATURES, FEATURE_IDS, type FeatureId } from "@/lib/features";
import { setFeatureAccess } from "@/lib/features.functions";
import { cn } from "@/lib/utils";

/** One switch per platform feature. Opening one never opens another. */
export function FeatureSwitches() {
  const access = useFeatures();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [asking, setAsking] = useState<FeatureId | null>(null);
  const save = useServerFn(setFeatureAccess);
  const change = useMutation({
    mutationFn: save,
    onSuccess: async (result) => {
      if (!result.ok) return;
      await queryClient.invalidateQueries({ queryKey: featuresKey });
      await Promise.all([router.invalidate(), queryClient.invalidateQueries({ queryKey: ["admin", "overview"] })]);
      setAsking(null);
    },
  });
  const failure = change.data && !change.data.ok ? change.data.error : change.isError ? "The change could not be saved. Try again." : null;
  const opening = asking ? !access[asking] : false;

  return (
    <section aria-labelledby="feature-access">
      <h2 id="feature-access" className="display text-4xl">
        Feature access (Admin)
      </h2>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        Closed features show “Coming soon” to visitors and members. Admins can always use them.
      </p>
      <ul className="mt-6 divide-y divide-border border border-border bg-card">
        {FEATURE_IDS.map((id) => (
          <li key={id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5 py-4">
            <div className="min-w-0">
              <h3 className="font-semibold">{FEATURES[id].name}</h3>
              <p className={cn("mt-1 text-sm", access[id] ? "text-primary" : "text-muted-foreground")}>
                {access[id] ? "Public" : "Coming soon"}
                {id === "public_download" && !access[id] ? " · Needs a public launcher file first" : ""}
              </p>
            </div>
            <button
              type="button"
              disabled={id === "public_download" && !access[id]}
              aria-label={`${access[id] ? "Close" : "Open"} ${FEATURES[id].name}`}
              className={cn(outlineButton, "px-4 py-2")}
              onClick={() => {
                change.reset();
                setAsking(id);
              }}
            >
              {access[id] ? "Close" : "Open to everyone"}
            </button>
          </li>
        ))}
      </ul>

      <AlertDialog open={asking !== null} onOpenChange={(open) => (open || change.isPending ? undefined : setAsking(null))}>
        <AlertDialogContent className="rounded-md border-border bg-card">
          {asking ? (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle className="display text-3xl">
                  {opening ? "Open" : "Close"} {FEATURES[asking].name}?
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {opening
                    ? "Every visitor and member can use it right away. The other features stay as they are."
                    : "Visitors and members will see “Coming soon” again. Nothing is deleted."}
                </AlertDialogDescription>
              </AlertDialogHeader>
              {failure ? <Notice tone="error">{failure}</Notice> : null}
              <AlertDialogFooter>
                <AlertDialogCancel disabled={change.isPending} className={cn(outlineButton, "mt-0 h-auto px-4 py-2")}>
                  Cancel
                </AlertDialogCancel>
                <button
                  type="button"
                  disabled={change.isPending}
                  className={cn(primaryButton, "px-4 py-2")}
                  onClick={() => change.mutate({ data: { feature: asking, isPublic: opening } })}
                >
                  {change.isPending ? "Saving…" : opening ? "Open to everyone" : "Close to the public"}
                </button>
              </AlertDialogFooter>
            </>
          ) : null}
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
