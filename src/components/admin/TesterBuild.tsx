import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Send, Upload } from "lucide-react";
import { useRef, useState } from "react";

import { Notice } from "@/components/account/Fields";
import { outlineButton, primaryButton } from "@/components/marketplace/styles";
import { supabase } from "@/integrations/supabase/client";
import {
  TESTER_BUCKET,
  TESTER_BUILD_META,
  TESTER_FILE,
  TESTER_FILE_BYTES,
  TESTER_FILE_SHA256,
  buildFileProblem,
  formatMiB,
  hashProblem,
  parseManifest,
  releaseFileProblem,
  releasePath,
  toHex,
  verifyManifestSignature,
  type ReleaseInfo,
  type ReleaseManifest,
} from "@/lib/tester";
import { getTesterState, publishTesterRelease } from "@/lib/tester.functions";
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
          Tester build (admin)
        </h2>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          The private file approved testers download from the tester page. It is never public; each download
          uses a one-minute personal link.
        </p>
      </div>
      <ReleasePublisher release={data?.release ?? null} loaded={Boolean(data)} />
      <div className="grid gap-4 border border-border bg-card p-5 sm:p-6">
        <h3 className="display text-2xl">Fallback build 0.20.5 (admin)</h3>
        <p className="text-sm text-muted-foreground">
          Offered on the tester page only while no signed update is active. It stays in private storage either way.
        </p>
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
            {phase === "checking"
              ? "Checking file…"
              : phase === "uploading"
                ? "Uploading…"
                : data?.fileReady
                  ? "Replace build file"
                  : "Upload build file"}{" "}
            (admin)
          </label>
          <p className="text-sm text-muted-foreground">Name, size and checksum are verified before anything is sent.</p>
        </div>
      </div>
    </section>
  );
}

type Check =
  | { state: "idle" }
  | { state: "checking" }
  | { state: "error"; text: string }
  | { state: "ready"; manifest: ReleaseManifest };

/** Everything that can be checked without sending anything: manifest shape, signature, file name, size, checksum. */
async function checkReleaseFiles(zip: File, json: File): Promise<Check> {
  const error = (text: string): Check => ({ state: "error", text });
  try {
    if (json.size > 4096) return error("The manifest file is too large to be a release manifest.");
    let raw: unknown;
    try {
      raw = JSON.parse(await json.text());
    } catch {
      return error("The manifest file is not valid JSON.");
    }
    const parsed = parseManifest(raw);
    if (!parsed.ok) return error(parsed.error);
    const manifest = parsed.manifest;
    const problem = releaseFileProblem(zip, manifest);
    if (problem) return error(problem);
    if (!(await verifyManifestSignature(manifest))) return error("The manifest signature is not valid for the SIXM release key.");
    if (toHex(await crypto.subtle.digest("SHA-256", await zip.arrayBuffer())) !== manifest.sha256) {
      return error("The ZIP's SHA-256 checksum does not match the manifest.");
    }
    return { state: "ready", manifest };
  } catch {
    return error("The files could not be read. Choose them again.");
  }
}

/** A finished earlier upload of the same version: storage refuses to replace it, which is what a retry wants. */
function alreadyStored(error: { message: string }): boolean {
  const code = (error as { statusCode?: unknown }).statusCode;
  return String(code) === "409" || /already exists|duplicate/i.test(error.message);
}

const fileInput =
  "block w-full text-sm text-foreground file:mr-4 file:cursor-pointer file:border file:border-border file:bg-background file:px-4 file:py-2.5 file:text-xs file:rounded-md file:font-medium file:text-foreground disabled:opacity-60";

function ReleasePublisher({ release, loaded }: { release: ReleaseInfo | null; loaded: boolean }) {
  const queryClient = useQueryClient();
  const publish = useServerFn(publishTesterRelease);
  const [zip, setZip] = useState<File | null>(null);
  const [json, setJson] = useState<File | null>(null);
  const [check, setCheck] = useState<Check>({ state: "idle" });
  const [phase, setPhase] = useState<"idle" | "uploading" | "activating">("idle");
  const [result, setResult] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const latest = useRef(0);

  async function inspect(nextZip: File | null, nextJson: File | null) {
    const run = ++latest.current;
    setResult(null);
    if (!nextZip || !nextJson) {
      setCheck({ state: "idle" });
      return;
    }
    setCheck({ state: "checking" });
    const outcome = await checkReleaseFiles(nextZip, nextJson);
    if (run === latest.current) setCheck(outcome);
  }

  async function send() {
    if (check.state !== "ready" || !zip) return;
    const manifest = check.manifest;
    setResult(null);
    try {
      setPhase("uploading");
      // Sent with the signed-in admin's own session straight to private storage; never replaces a file.
      const upload = await supabase.storage
        .from(TESTER_BUCKET)
        .upload(releasePath(manifest.version), zip, { upsert: false, contentType: "application/zip", cacheControl: "0" });
      if (upload.error && !alreadyStored(upload.error)) {
        setResult({ tone: "error", text: "The upload was refused or interrupted. Nothing was activated. Press Publish update to try again." });
        return;
      }
      setPhase("activating");
      const outcome = await publish({ data: manifest });
      if (!outcome.ok) {
        setResult({ tone: "error", text: `${outcome.error} The current release is unchanged; you can press Publish update again.` });
        return;
      }
      setResult({ tone: "success", text: `SIXM ${outcome.version} is active. Approved testers and the launcher get it from now on.` });
      await queryClient.invalidateQueries({ queryKey: ["tester"] });
    } catch {
      setResult({ tone: "error", text: "Publishing was interrupted. A finished upload is kept, so press Publish update to try again." });
    } finally {
      setPhase("idle");
    }
  }

  const busy = phase !== "idle";
  return (
    <div className="grid gap-5 border border-border bg-card p-5 sm:p-6">
      <div>
        <h3 className="display text-2xl">Automatic update (admin)</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Choose the release ZIP and its signed manifest. Both are checked here and again on the server before the
          release becomes active. Published files are kept and cannot be replaced.
        </p>
      </div>
      <p className="text-sm">
        <span className="eyebrow mr-3 text-xs text-muted-foreground">Active release</span>
        {!loaded ? (
          <span className="text-muted-foreground">Checking…</span>
        ) : release ? (
          <span className="text-primary">
            {release.version} · {formatMiB(release.bytes)} · <span className="font-mono text-xs break-all">{release.sha256}</span>
          </span>
        ) : (
          <span>None yet · testers get the 0.20.5 fallback</span>
        )}
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <label htmlFor="release-zip" className="text-sm font-semibold">
            Release ZIP (.zip)
          </label>
          <input
            id="release-zip"
            type="file"
            accept=".zip,application/zip,application/x-zip-compressed"
            disabled={busy}
            className={fileInput}
            onChange={(event) => {
              const file = event.target.files?.[0] ?? null;
              setZip(file);
              void inspect(file, json);
            }}
          />
        </div>
        <div className="grid gap-2">
          <label htmlFor="release-manifest" className="text-sm font-semibold">
            Signed manifest (.json)
          </label>
          <input
            id="release-manifest"
            type="file"
            accept=".json,application/json"
            disabled={busy}
            className={fileInput}
            onChange={(event) => {
              const file = event.target.files?.[0] ?? null;
              setJson(file);
              void inspect(zip, file);
            }}
          />
        </div>
      </div>
      <div aria-live="polite" className="grid gap-3">
        {check.state === "checking" ? <p className="text-sm text-muted-foreground">Checking name, size, checksum and signature…</p> : null}
        {check.state === "error" ? <Notice tone="error">{check.text} Nothing was uploaded.</Notice> : null}
        {check.state === "ready" && !result ? (
          <Notice tone="success">
            Ready: SIXM {check.manifest.version} · {check.manifest.bytes.toLocaleString("en-GB")} bytes · name, size,
            checksum and signature all match.
          </Notice>
        ) : null}
        {result ? <Notice tone={result.tone}>{result.text}</Notice> : null}
      </div>
      <button
        type="button"
        disabled={busy || check.state !== "ready"}
        onClick={() => void send()}
        className={cn(primaryButton, "justify-self-start disabled:pointer-events-none disabled:opacity-50")}
      >
        {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Send className="h-4 w-4" aria-hidden="true" />}
        {phase === "uploading"
          ? "Uploading…"
          : phase === "activating"
            ? "Verifying and activating…"
            : "Publish update"}{" "}
        (admin)
      </button>
    </div>
  );
}
