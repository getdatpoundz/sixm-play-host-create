import { featureHead } from "@/lib/features";
import { FeatureGate } from "@/components/features/FeatureGate";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";

import { useAuth } from "@/components/account/AuthProvider";
import { LoadingPanel, Notice } from "@/components/account/Fields";
import { MarketplaceShell, PageHeading } from "@/components/marketplace/MarketplaceShell";
import { RequireAccount } from "@/components/marketplace/RequireAccount";
import {
  Field,
  ListingFields,
  VersionFields,
  emptyListing,
  emptyVersion,
  uploadScriptFile,
} from "@/components/marketplace/ScriptForm";
import { fieldClass, primaryButton } from "@/components/marketplace/styles";
import { Input } from "@/components/ui/input";
import { displayNameSchema, firstIssue, listingSchema, versionSchema } from "@/lib/marketplace";
import { createScript, getDashboard } from "@/lib/marketplace.functions";
import { pageHead } from "@/lib/seo";
import { cn } from "@/lib/utils";

const title = "Publish a GTA 6 Server Script — SIXM Script Marketplace";
const description = "Share your custom GTA 6 (GTA VI) server script with SIXM server owners. Upload a .zip, describe it and SIXM reviews it before it is listed.";

export const Route = createFileRoute("/marketplace/publish")({
  staticData: { sitemap: false },
  head: ({ match }) => featureHead("marketplace", match.context.features.marketplace, pageHead({ title, description, path: "/marketplace/publish" })),
  component: () => (
    <FeatureGate feature="marketplace">
      <PublishPage />
    </FeatureGate>
  ),
});

function PublishPage() {
  return (
    <MarketplaceShell>
      <PageHeading eyebrow="For creators" title="Publish a script">
        Share your script for free with SIXM server owners. Every script is reviewed by SIXM before it
        appears in the marketplace.
      </PageHeading>
      <RequireAccount reason="You need a SIXM account to publish scripts.">
        <PublishForm />
      </RequireAccount>
    </MarketplaceShell>
  );
}

function PublishForm() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const loadDashboard = useServerFn(getDashboard);
  const create = useServerFn(createScript);
  const dashboard = useQuery({ queryKey: ["marketplace", "dashboard"], queryFn: () => loadDashboard() });
  const [displayName, setDisplayName] = useState("");
  const [listing, setListing] = useState(emptyListing);
  const [version, setVersion] = useState(emptyVersion);
  const [error, setError] = useState<string | null>(null);

  const needsName = dashboard.data ? !dashboard.data.creatorName : false;

  const publish = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Sign in to publish a script.");
      if (needsName) {
        const name = displayNameSchema.safeParse(displayName);
        if (!name.success) throw new Error(firstIssue(name.error));
      }
      const checkedListing = listingSchema.safeParse(listing);
      if (!checkedListing.success) throw new Error(firstIssue(checkedListing.error));
      const checkedVersion = versionSchema.safeParse(version);
      if (!checkedVersion.success) throw new Error(firstIssue(checkedVersion.error));
      const file = await uploadScriptFile(user.id, version);
      const result = await create({
        data: { displayName, ...listing, version: version.version, changelog: version.changelog, ...file },
      });
      if (!result.ok) throw new Error(result.error);
      return result;
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["marketplace"] });
      await navigate({ to: "/marketplace/dashboard" });
    },
    onError: (failure) => setError(failure instanceof Error ? failure.message : "The script could not be submitted."),
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    publish.mutate();
  }

  if (dashboard.isPending) return <LoadingPanel label="Loading your creator details" />;
  if (dashboard.isError) return <div className="mt-10 max-w-xl"><Notice tone="error">Your creator details could not load. Reload the page to try again.</Notice></div>;

  return (
    <form onSubmit={submit} noValidate className="mt-10 grid max-w-3xl gap-10">
      <section aria-labelledby="creator-heading" className="grid gap-6 border border-border bg-surface p-6 sm:p-8">
        <h2 id="creator-heading" className="display text-3xl">
          Creator
        </h2>
        {needsName ? (
          <Field label="Creator name" hint="Shown publicly on your scripts instead of your email. It cannot be changed here later.">
            {(id) => (
              <Input id={id} value={displayName} maxLength={32} onChange={(event) => setDisplayName(event.target.value)} className={cn(fieldClass, "h-12 max-w-sm")} />
            )}
          </Field>
        ) : (
          <p className="text-foreground/85">
            Publishing as <span className="text-primary">{dashboard.data.creatorName}</span>
          </p>
        )}
      </section>

      <section aria-labelledby="listing-heading" className="grid gap-6 border border-border bg-surface p-6 sm:p-8">
        <h2 id="listing-heading" className="display text-3xl">
          Listing
        </h2>
        <ListingFields value={listing} onChange={setListing} />
      </section>

      <section aria-labelledby="file-heading" className="grid gap-6 border border-border bg-surface p-6 sm:p-8">
        <h2 id="file-heading" className="display text-3xl">
          File
        </h2>
        <VersionFields value={version} onChange={setVersion} />
      </section>

      {error ? <Notice tone="error">{error}</Notice> : null}
      <div>
        <button type="submit" disabled={publish.isPending} className={primaryButton}>
          {publish.isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
          {publish.isPending ? "Uploading" : "Submit for review"}
        </button>
        <p className="mt-3 text-sm text-muted-foreground">
          Your script stays hidden until a SIXM admin has approved it. This first version of the marketplace
          is for free scripts.
        </p>
      </div>
    </form>
  );
}
