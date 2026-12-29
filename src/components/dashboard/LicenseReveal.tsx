import { AdminTag } from "@/components/features/AdminTag";
import { Check, Copy } from "lucide-react";
import { useState } from "react";

import { outlineButton } from "@/components/marketplace/styles";

/** Shows a newly issued license. It exists only in this page's memory and cannot be shown again. */
export function LicenseReveal({ license }: { license: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div role="status" className="border border-primary bg-background p-5">
      <p className="eyebrow text-xs text-primary">Your server license<AdminTag feature="server_hosting" /> · shown once</p>
      <p className="mt-3 break-all font-mono text-sm" data-testid="license-value">{license}</p>
      <p className="mt-3 text-sm text-muted-foreground">
        Copy it now and keep it private. SIXM stores only a fingerprint, so it cannot be shown again; you can replace it at any time.
      </p>
      <button
        type="button"
        className={`${outlineButton} mt-4 px-4 py-2.5`}
        onClick={() => {
          void navigator.clipboard.writeText(license).then(() => setCopied(true));
        }}
      >
        {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
        {copied ? "Copied" : "Copy license"}<AdminTag feature="server_hosting" />
      </button>
    </div>
  );
}
