import { redirectIfComingSoon } from "@/lib/upcoming";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import { useAuth } from "@/components/account/AuthProvider";
import { LoadingPanel, Notice } from "@/components/account/Fields";
import { DownloadAction } from "@/components/marketplace/DownloadAction";
import { MarketplaceShell, PageHeading } from "@/components/marketplace/MarketplaceShell";
import { RequireAccount } from "@/components/marketplace/RequireAccount";
import { StatusChip } from "@/components/marketplace/ScriptCard";
import {
  ListingFields,
  VersionFields,
  emptyListing,
  emptyVersion,
  uploadScriptFile,
  type ListingValues,
} from "@/components/marketplace/ScriptForm";
import { outlineButton, primaryButton } from "@/components/marketplace/styles";
import { firstIssue, formatBytes, formatDate, listingSchema, versionSchema, type OwnScript } from "@/lib/marketplace";
import { addVersion, getOwnScript, setPublished, updateScript } from "@/lib/marketplace.functions";

export const Route = createFileRoute("/marketplace/edit/$scriptId")({
  beforeLoad: () => redirectIfComingSoon("/marketplace"),
  staticData: { sitemap: false },
  head: () => ({
    meta: [
      { title: "Manage script — SIXM Script Marketplace" },
      { name: "description", content: "Edit your script listing, upload a new version or unpublish it." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: EditPage,
});

function EditPage() {
  const { scriptId } = Route.useParams();
  return (
    <MarketplaceShell>
      <Link to="/marketplace/dashboard" className="eyebrow inline-flex items-center gap-2 text-xs text-foreground/75 transition-colors hover:text-primary">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        My scripts
      </Link>
      <div className="mt-8">
        <PageHeading eyebrow="For creators" title="Manage script" />
      </div>
      <RequireAccount reason="Sign in to manage your scripts.">
        <Editor scriptId={scriptId} />
      </RequireAccount>
    </MarketplaceShell>
  );
}

const VERSION_LABEL = { pending: "In review", approved: "Approved", rejected: "Not approved" } as const;

function Editor({ scriptId }: { scriptId: string }) {
  const load = useServerFn(getOwnScript);
  const valid = /^[0-9a-f-]{36}$/i.test(scriptId);
  const { data, isPending, isError } = useQuery({
    queryKey: ["marketplace", "own", scriptId],
    queryFn: () => load({ data: { id: scriptId } }),
    enabled: valid,
  });

  if (!valid || data === null) {
    return (
      <div className="mt-10 max-w-xl">
        <Notice tone="error">That script could not be found among your scripts.</Notice>
      </div>
    );
  }
  if (isPending) return <LoadingPanel label="Loading the script" />;
  if (isError) {
    return (
      <div className="mt-10 max-w-xl">
        <Notice tone="error">The script could not load. Reload the page to try again.</Notice>
      </div>
    );
  }
  return <EditorForms script={data} />;
}

function EditorForms({ script }: { script: OwnScript }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const save = useServerFn(updateScript);
  const upload = useServerFn(addVersion);
  const publish = useServerFn(setPublished);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["marketplace"] });

  const [listing, setListing] = useState<ListingValues>(emptyListing);
  useEffect(() => {
    setListing({
      title: script.title,
      summary: script.summary,
      description: script.description,
      installGuide: script.installGuide,
      category: script.category,
    });
  }, [script]);
  const [version, setVersion] = useState(emptyVersion);
  const [listingNote, setListingNote] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [versionNote, setVersionNote] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const saveListing = useMutation({
    mutationFn: async () => {
      const checked = listingSchema.safeParse(listing);
      if (!checked.success) throw new Error(firstIssue(checked.error));
      const result = await save({ data: { id: script.id, ...listing } });
      if (!result.ok) throw new Error(result.error);
    },
    onSuccess: async () => {
      await refresh();
      setListingNote({ tone: "success", text: "Listing saved." });
    },
    onError: (failure) => setListingNote({ tone: "error", text: failure instanceof Error ? failure.message : "The changes could not be saved." }),
  });

  const submitVersion = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Sign in to upload a version.");
      const checked = versionSchema.safeParse(version);
      if (!checked.success) throw new Error(firstIssue(checked.error));
      const file = await uploadScriptFile(user.id, version);
      const result = await upload({
        data: { scriptId: script.id, version: version.version, changelog: version.changelog, ...file },
      });
      if (!result.ok) throw new Error(result.error);
    },
    onSuccess: async () => {
      await refresh();
      setVersion({ ...emptyVersion, version: "" });
      setVersionNote({ tone: "success", text: "Version submitted. It goes live once SIXM has approved it." });
    },
    onError: (failure) => setVersionNote({ tone: "error", text: failure instanceof Error ? failure.message : "The version could not be submitted." }),
  });

  const togglePublished = useMutation({
    mutationFn: async (published: boolean) => {
      const result = await publish({ data: { id: script.id, published } });
      if (!result.ok) throw new Error(result.error);
    },
    onSuccess: async () => {
      setStatusNote(null);
      await refresh();
    },
    onError: (failure) => setStatusNote(failure instanceof Error ? failure.message : "The change could not be saved."),
  });

  const hasPending = script.versions.some((item) => item.status === "pending");

  return (
    <div className="mt-10 grid max-w-3xl gap-10">
      <section aria-labelledby="status-heading" className="grid gap-4 border border-border bg-surface p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="status-heading" className="display min-w-0 text-3xl break-words">
            {script.title}
          </h2>
          <StatusChip status={script.status} />
        </div>
        <p className="text-sm text-muted-foreground">
          {script.status === "pending" && "Waiting for a SIXM admin to review it. It is not visible to others yet."}
          {script.status === "approved" && "Live in the marketplace."}
          {script.status === "unpublished" && "Hidden from the marketplace by you."}
          {script.status === "rejected" && "Not listed. Fix what the note below describes and upload a new version to send it back to review."}
        </p>
        {script.status === "rejected" && script.reviewNote ? (
          <p className="border-l-2 border-destructive pl-3 text-sm text-foreground/85">Note from SIXM: {script.reviewNote}</p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          {script.status === "approved" ? (
            <Link to="/marketplace/$slug" params={{ slug: script.slug }} className={outlineButton}>
              View listing
            </Link>
          ) : null}
          {script.status === "approved" || script.status === "pending" ? (
            <button type="button" disabled={togglePublished.isPending} onClick={() => togglePublished.mutate(false)} className={outlineButton}>
              Unpublish
            </button>
          ) : null}
          {script.status === "unpublished" ? (
            <button type="button" disabled={togglePublished.isPending} onClick={() => togglePublished.mutate(true)} className={primaryButton}>
              Publish again
            </button>
          ) : null}
        </div>
        {statusNote ? <Notice tone="error">{statusNote}</Notice> : null}
      </section>

      <form
        noValidate
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          setListingNote(null);
          saveListing.mutate();
        }}
        aria-labelledby="edit-listing-heading"
        className="grid gap-6 border border-border bg-surface p-6 sm:p-8"
      >
        <h2 id="edit-listing-heading" className="display text-3xl">
          Listing
        </h2>
        <ListingFields value={listing} onChange={setListing} />
        {listingNote ? <Notice tone={listingNote.tone}>{listingNote.text}</Notice> : null}
        <div>
          <button type="submit" disabled={saveListing.isPending} className={primaryButton}>
            {saveListing.isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
            Save listing
          </button>
        </div>
      </form>

      <section aria-labelledby="edit-versions-heading" className="grid gap-6 border border-border bg-surface p-6 sm:p-8">
        <h2 id="edit-versions-heading" className="display text-3xl">
          Versions
        </h2>
        <ul className="grid gap-3">
          {script.versions.map((item) => (
            <li key={item.id} className="grid gap-3 border border-border p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
              <div className="min-w-0">
                <p className="font-mono text-sm">
                  <span className="text-primary">v{item.version}</span> · {VERSION_LABEL[item.status]}
                </p>
                <p className="mt-1 font-mono text-xs text-muted-foreground">
                  {formatDate(item.createdAt)} · {formatBytes(item.fileSize)}
                </p>
                {item.status === "rejected" && item.reviewNote ? (
                  <p className="mt-2 text-sm text-foreground/85">Note from SIXM: {item.reviewNote}</p>
                ) : null}
              </div>
              <DownloadAction scriptId={script.id} versionId={item.id} label="Download" variant="outline" />
            </li>
          ))}
        </ul>
      </section>

      <form
        noValidate
        onSubmit={(event: FormEvent) => {
          event.preventDefault();
          setVersionNote(null);
          submitVersion.mutate();
        }}
        aria-labelledby="new-version-heading"
        className="grid gap-6 border border-border bg-surface p-6 sm:p-8"
      >
        <h2 id="new-version-heading" className="display text-3xl">
          Upload a new version
        </h2>
        {hasPending ? (
          <p className="text-muted-foreground">
            A version is already waiting for review. You can upload the next one once it has been reviewed.
          </p>
        ) : (
          <>
            <VersionFields value={version} onChange={setVersion} />
            <div>
              <button type="submit" disabled={submitVersion.isPending} className={primaryButton}>
                {submitVersion.isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                {submitVersion.isPending ? "Uploading" : "Submit version for review"}
              </button>
            </div>
          </>
        )}
        {versionNote ? <Notice tone={versionNote.tone}>{versionNote.text}</Notice> : null}
      </form>
    </div>
  );
}
