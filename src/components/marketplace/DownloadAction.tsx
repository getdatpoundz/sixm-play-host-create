import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Download, Loader2 } from "lucide-react";
import { useState } from "react";

import { useAuth } from "@/components/account/AuthProvider";
import { Notice } from "@/components/account/Fields";
import { getDownload } from "@/lib/marketplace.functions";
import { cn } from "@/lib/utils";

import { outlineButton, primaryButton } from "./styles";

/** Starts a download through a short-lived private link. Signed-out visitors are sent to sign in. */
export function DownloadAction({
  scriptId,
  versionId,
  label = "Download",
  variant = "primary",
  className,
}: {
  scriptId: string;
  versionId?: string;
  label?: string;
  variant?: "primary" | "outline";
  className?: string;
}) {
  const { status } = useAuth();
  const queryClient = useQueryClient();
  const request = useServerFn(getDownload);
  const [error, setError] = useState<string | null>(null);
  const download = useMutation({
    mutationFn: () => request({ data: { scriptId, ...(versionId ? { versionId } : {}) } }),
    onSuccess: (result) => {
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setError(null);
      void queryClient.invalidateQueries({ queryKey: ["marketplace"] });
      window.location.assign(result.url);
    },
    onError: () => setError("The download could not be started. Try again."),
  });
  const classes = cn(variant === "primary" ? primaryButton : outlineButton, className);

  if (status !== "signedIn") {
    return (
      <Link to="/account" className={classes}>
        <Download className="h-4 w-4" aria-hidden="true" />
        Sign in to download
      </Link>
    );
  }
  return (
    <div className="grid gap-3">
      <button type="button" onClick={() => download.mutate()} disabled={download.isPending} className={classes}>
        {download.isPending ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <Download className="h-4 w-4" aria-hidden="true" />
        )}
        {label}
      </button>
      {error ? <Notice tone="error">{error}</Notice> : null}
    </div>
  );
}
