import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Upload } from "lucide-react";
import { useRef, useState } from "react";

import { Notice } from "@/components/account/Fields";
import { outlineButton } from "@/components/marketplace/styles";
import { supabase } from "@/integrations/supabase/client";
import {
  TESTER_BUCKET,
  TESTER_BUILD_META,
  TESTER_FILE,
  TESTER_FILE_BYTES,
  TESTER_FILE_SHA256,
  buildFileProblem,
  hashProblem,
  toHex,
} from "@/lib/tester";
import { getTesterState } from "@/lib/tester.functions";
import { cn } from "@/lib/utils";

/** Admin-only: checks the chosen file in the browser, then sends it straight to private storage. */
export function TesterBuild() {
  const queryClient = useQueryClient();
  const load = useServerFn(getTesterState);
  const { data, isError } = useQuery({ queryKey: ["tester", "state", "admin-build"], queryFn: () => load() });
  const input = useRef<HTMLInputElement>(null);
  const [phase, setPhase] = useState<"idle" | "checking" | "uploading">("idle");
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  async function send(file: File) {
    setMessage(null);
    const problem = buildFileProblem(file);
    if (problem) {
      setMessage({ tone: "error", text: `${problem} Nothing was uploaded.` });
      return;
    }
    try {
      setPhase("checking");
      const mismatch = hashProblem(toHex(await crypto.subtle.digest("SHA-256", await file.arrayBuffer())));
      if (mismatch) {
        setMessage({ tone: "error", text: mismatch });
        return;
      }
      setPhase("uploading");
      // Uses the signed-in admin's own session; storage accepts this exact path from admins only.
      const { error } = await supabase.storage
        .from(TESTER_BUCKET)
        .upload(TESTER_FILE, file, { upsert: true, contentType: "application/zip", cacheControl: "0" });
      if (error) {
        setMessage({ tone: "error", text: "The upload was refused or interrupted. Check your connection and try again." });
        return;
      }
      setMessage({ tone: "success", text: "The build is uploaded. Approved testers can download it now." });
      await queryClient.invalidateQueries({ queryKey: ["tester"] });
    } catch {
      setMessage({ tone: "error", text: "The file could not be read or uploaded. Try again." });
    } finally {
      setPhase("idle");
      if (input.current) input.current.value = "";
    }
  }

  const busy = phase !== "idle";
  return (
    <section aria-labelledby="tester-build-heading" className="grid gap-5">
      <div>
        <h2 id="tester-build-heading" className="display text-4xl">
          Tester build
        </h2>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          The private file approved testers download from the tester page. It is never public; each download
          uses a one-minute personal link.
        </p>
      </div>
      <div className="grid gap-4 border border-border bg-card p-5 sm:p-6">
        <dl className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-[auto_minmax(0,1fr)]">
          <dt className="eyebrow text-xs text-muted-foreground">Status</dt>
          <dd>
            {isError ? (
              <span className="text-destructive">Could not be checked</span>
            ) : !data ? (
              <span className="text-muted-foreground">Checking…</span>
            ) : data.fileReady ? (
              <span className="text-primary">Uploaded · available to testers</span>
            ) : (
              <span className="text-foreground">Not uploaded yet · testers see "not available yet"</span>
            )}
          </dd>
          <dt className="eyebrow text-xs text-muted-foreground">Build</dt>
          <dd>SIXM {TESTER_BUILD_META}</dd>
          <dt className="eyebrow text-xs text-muted-foreground">File name</dt>
          <dd className="font-mono text-xs break-all">{TESTER_FILE}</dd>
          <dt className="eyebrow text-xs text-muted-foreground">Size</dt>
          <dd className="font-mono text-xs">{TESTER_FILE_BYTES.toLocaleString("en-GB")} bytes</dd>
          <dt className="eyebrow text-xs text-muted-foreground">SHA-256</dt>
          <dd className="font-mono text-xs break-all">{TESTER_FILE_SHA256}</dd>
        </dl>
        {message ? <Notice tone={message.tone}>{message.text}</Notice> : null}
        <div className="flex flex-wrap items-center gap-4">
          <input
            ref={input}
            id="tester-build-file"
            type="file"
            accept=".zip,application/zip,application/x-zip-compressed"
            className="sr-only"
            disabled={busy}
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void send(file);
            }}
          />
          <label
            htmlFor="tester-build-file"
            className={cn(outlineButton, "cursor-pointer px-4 py-3 text-xs focus-within:ring-2 focus-within:ring-ring", busy && "pointer-events-none opacity-60")}
          >
            {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Upload className="h-4 w-4" aria-hidden="true" />}
            {phase === "checking" ? "Checking file…" : phase === "uploading" ? "Uploading…" : data?.fileReady ? "Replace build file" : "Upload build file"}
          </label>
          <p className="text-sm text-muted-foreground">Name, size and checksum are verified before anything is sent.</p>
        </div>
      </div>
    </section>
  );
}
