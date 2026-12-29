import { Link } from "@tanstack/react-router";
import { FileArchive, FolderOpen, Loader2 } from "lucide-react";
import { useRef, useState, type ChangeEvent } from "react";

import { Notice } from "@/components/account/Fields";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { outlineButton, primaryButton } from "@/components/marketplace/styles";
import { IMPORT_LIMITS, VERDICTS, analyseImport, formatBytes, type ImportReport, type Verdict } from "@/lib/fivem-import";
import type { FeatureStatus } from "@/lib/servers";
import { ZipError, readZipEntries, readZipText } from "@/lib/zip-reader";

type State = { step: "idle" } | { step: "working"; name: string } | { step: "done"; name: string; report: ImportReport } | { step: "error"; message: string };

async function fromZip(file: File): Promise<ImportReport> {
  const { entries, truncated } = await readZipEntries(file, IMPORT_LIMITS.entries);
  const byPath = new Map(entries.map((entry) => [entry.path, entry]));
  const report = await analyseImport(entries, async (path) => {
    const entry = byPath.get(path);
    return entry ? readZipText(file, entry, IMPORT_LIMITS.textBytes) : null;
  });
  return truncated ? { ...report, truncated: true } : report;
}

function fromFolder(files: File[]): Promise<ImportReport> {
  const byPath = new Map(files.map((file) => [file.webkitRelativePath || file.name, file]));
  return analyseImport(
    Array.from(byPath, ([path, file]) => ({ path, size: file.size })),
    async (path) => {
      const file = byPath.get(path);
      return file ? file.slice(0, IMPORT_LIMITS.textBytes).text().catch(() => null) : null;
    },
  );
}

const count = (amount: number, word: string) => `${amount} ${word}${amount === 1 ? "" : "s"}`;
const verdictOrder: Verdict[] = ["rewrite", "loader", "escrowed", "builtin", "empty"];
const panel = "border border-border bg-card p-5 sm:p-6";

const carries: { item: string; status: FeatureStatus; note: string }[] = [
  { item: "Server name, description, language and Discord link", status: "Live", note: "Enter them when you register your SIXM server." },
  { item: "Player slots", status: "Live", note: "SIXM RP and Free Roam run 2 to 32 seats today. Larger worlds are planned." },
  { item: "Lua, JavaScript and C# scripts", status: "Planned", note: "SIXM RP has no public scripting interface yet. Automatic conversion is not available." },
  { item: "Maps, interiors and vehicles", status: "Planned", note: "SIXM cannot load custom game files from a server yet." },
  { item: "Database and player data", status: "Unavailable", note: "Your database stays with you. SIXM does not read or move it." },
  { item: "Permissions (ACE rules)", status: "Unavailable", note: "SIXM staff roles are set per server in your dashboard and are not imported." },
  { item: "Escrow-protected resources", status: "Unavailable", note: "They are never opened or decrypted. Ask the creator for a SIXM version." },
];

function Report({ name, report }: { name: string; report: ImportReport }) {
  const { config, resources, counts } = report;
  const shown = resources.slice(0, IMPORT_LIMITS.rows);
  const missing = resources.filter((resource) => resource.missing.length);
  const idle = config ? resources.filter((resource) => !resource.started && resource.verdict !== "builtin") : [];
  return (
    <div className="mt-8 grid gap-6" data-testid="import-report">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-4">
        <h2 className="display min-w-0 break-words text-3xl sm:text-4xl">
          Report for {name} (admin)
        </h2>
        <p className="font-mono text-xs text-muted-foreground">{report.mappingVersion}</p>
      </div>

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {([
          ["Resources", String(resources.length)],
          ["Need rewriting", String(counts.rewrite)],
          ["Protected", String(counts.escrowed)],
          ["Files read", `${report.files.toLocaleString("en")} · ${formatBytes(report.bytes)}`],
        ] as const).map(([label, value]) => (
          <div key={label} className="border border-border bg-card p-4">
            <dt className="eyebrow text-xs text-muted-foreground">{label}</dt>
            <dd className="display mt-2 break-words text-2xl sm:text-3xl">{value}</dd>
          </div>
        ))}
      </dl>

      {report.truncated ? <Notice tone="error">This setup is larger than the report can cover, so only part of it was analysed.</Notice> : null}
      {report.skipped ? <Notice tone="error">{count(report.skipped, "file path")} pointed outside the folder and {report.skipped === 1 ? "was" : "were"} left out.</Notice> : null}
      {!resources.length && !config ? <Notice tone="error">No server.cfg or resource manifest was found. Choose the folder that holds your server.cfg and resources.</Notice> : null}

      {config ? (
        <section aria-labelledby="import-config" className={panel}>
          <h3 id="import-config" className="display text-2xl">server.cfg</h3>
          <p className="mt-1 break-all font-mono text-xs text-muted-foreground">{config.path}</p>
          <dl className="mt-5 grid gap-4 sm:grid-cols-2">
            <div><dt className="eyebrow text-xs text-muted-foreground">Server name</dt><dd className="mt-1 break-words">{config.projectName || config.hostname || "Not set"}</dd></div>
            <div>
              <dt className="eyebrow text-xs text-muted-foreground">Player slots</dt>
              <dd className="mt-1">
                {config.maxClients === null ? "Not set" : `${config.maxClients} on FiveM`}
                {config.suggestedSeats !== null ? <span className="text-primary"> → {config.suggestedSeats} seats on SIXM today</span> : null}
              </dd>
            </div>
            <div><dt className="eyebrow text-xs text-muted-foreground">Started resources</dt><dd className="mt-1">{config.started.length}</dd></div>
            <div><dt className="eyebrow text-xs text-muted-foreground">Permission rules</dt><dd className="mt-1">{config.permissionRules} · not imported</dd></div>
          </dl>
          {config.secrets.length ? (
            <div className="mt-5">
              <Notice tone="error">
                Your configuration holds private values ({config.secrets.join(", ")}). They were not read into this report. Remove them before you share these files with anyone.
              </Notice>
            </div>
          ) : null}
          {config.startedMissing.length ? (
            <p className="mt-5 text-sm text-muted-foreground"><span className="text-foreground">Started but not in this upload:</span> <span className="break-words font-mono text-xs">{config.startedMissing.slice(0, 40).join(", ")}</span></p>
          ) : null}
          <Link to="/servers/create" className={`${primaryButton} mt-6`}>
            Register this server (admin)
          </Link>
        </section>
      ) : resources.length ? (
        <p className="text-sm text-muted-foreground">No server.cfg was found, so the report cannot tell which resources your server starts.</p>
      ) : null}

      {report.frameworks.length || report.databases.length || report.sqlFiles ? (
        <section aria-labelledby="import-stack" className={panel}>
          <h3 id="import-stack" className="display text-2xl">Framework and data</h3>
          <ul className="mt-4 grid gap-2 text-sm text-muted-foreground">
            {report.frameworks.length ? <li><span className="text-foreground">{report.frameworks.join(", ")}</span> detected. Scripts built on it depend on FiveM and will need SIXM versions.</li> : null}
            {report.databases.length || report.sqlFiles ? (
              <li><span className="text-foreground">Database{report.databases.length ? ` (${report.databases.join(", ")})` : ""}{report.sqlFiles ? `, ${count(report.sqlFiles, "SQL file")}` : ""}.</span> It stays on your side; SIXM does not read or move it.</li>
            ) : null}
            <li>Script files listed: {report.languages.lua} Lua, {report.languages.javascript} JavaScript, {report.languages.csharp} C#.</li>
          </ul>
        </section>
      ) : null}

      {resources.length ? (
        <section aria-labelledby="import-resources">
          <h3 id="import-resources" className="display text-2xl">Resources</h3>
          <ul className="mt-3 grid gap-x-6 gap-y-2 text-sm text-muted-foreground sm:grid-cols-2">
            {verdictOrder.filter((verdict) => counts[verdict]).map((verdict) => (
              <li key={verdict}><span className="text-foreground">{counts[verdict]} · {VERDICTS[verdict].label}.</span> {VERDICTS[verdict].reason}</li>
            ))}
          </ul>
          <ul className="mt-5 divide-y divide-border">
            {shown.map((resource) => (
              <li
                key={resource.path}
                className="grid gap-2 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-6"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold">{resource.name}</p>
                  <p className="mt-1 break-words font-mono text-xs text-muted-foreground">
                    {[resource.kinds.join(", ") || "No scripts or game files", count(resource.files, "file"), formatBytes(resource.bytes), config ? (resource.started ? "started" : "not started") : null].filter(Boolean).join(" · ")}
                  </p>
                  {resource.missing.length ? <p className="mt-1 break-words text-xs text-foreground/85">Needs, but not found: {resource.missing.join(", ")}</p> : null}
                </div>
                <span
                  className={`eyebrow justify-self-start border px-2 py-1 rounded-sm text-xs sm:justify-self-end ${resource.verdict === "escrowed" ? "border-destructive/70 text-foreground" : "border-foreground/30 text-foreground/80"}`}
                >
                  {VERDICTS[resource.verdict].label}
                </span>
              </li>
            ))}
          </ul>
          {resources.length > shown.length ? <p className="mt-3 text-sm text-muted-foreground">Showing the first {shown.length} of {resources.length} resources.</p> : null}
          {missing.length || idle.length ? (
            <p className="mt-4 text-sm text-muted-foreground">
              {missing.length ? `${count(missing.length, "resource")} ${missing.length === 1 ? "depends" : "depend"} on something that is not in this upload. ` : ""}
              {idle.length ? `${count(idle.length, "resource")} ${idle.length === 1 ? "is" : "are"} present but not started by server.cfg.` : ""}
            </p>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}

/** Reads a FiveM server folder in the visitor's browser and reports what a move to SIXM involves. */
export function ImportTool() {
  const [state, setState] = useState<State>({ step: "idle" });
  const zipInput = useRef<HTMLInputElement>(null);
  const folderInput = useRef<HTMLInputElement>(null);

  const run = async (name: string, work: () => Promise<ImportReport>) => {
    setState({ step: "working", name });
    try {
      setState({ step: "done", name, report: await work() });
    } catch (error) {
      setState({ step: "error", message: error instanceof ZipError ? error.message : "These files could not be read. Try again, or choose the server folder instead." });
    }
  };

  const onZip = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) void run(file.name, () => fromZip(file));
  };
  const onFolder = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    const first = files[0];
    if (first) void run((first.webkitRelativePath || first.name).split("/")[0] ?? "your folder", () => fromFolder(files));
  };

  const busy = state.step === "working";
  return (
    <div>
      <div className={panel}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="display text-2xl">Check your setup (admin)</h2>
          <StatusBadge status="In testing" />
        </div>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Choose your FiveM server folder or a ZIP of it. The report reads file names, server.cfg and resource manifests only.
          Files stay in your browser. The tool never uploads or changes them.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" disabled={busy} onClick={() => folderInput.current?.click()} className={primaryButton}>
            <FolderOpen className="h-4 w-4" aria-hidden="true" /> Choose folder (admin)
          </button>
          <button type="button" disabled={busy} onClick={() => zipInput.current?.click()} className={outlineButton}>
            <FileArchive className="h-4 w-4" aria-hidden="true" /> Choose ZIP (admin)
          </button>
        </div>
        <input ref={zipInput} type="file" accept=".zip,application/zip" className="sr-only" tabIndex={-1} aria-label="ZIP of your FiveM server" onChange={onZip} />
        <input ref={folderInput} type="file" multiple className="sr-only" tabIndex={-1} aria-label="Your FiveM server folder" onChange={onFolder} {...{ webkitdirectory: "" }} />
        <p className="mt-4 text-sm text-muted-foreground">On a phone, use a ZIP. Keep a backup of your server before you change anything.</p>
        {busy ? <p role="status" className="mt-5 flex items-center gap-3 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Reading {state.name}</p> : null}
        {state.step === "error" ? <div className="mt-5"><Notice tone="error">{state.message}</Notice></div> : null}
      </div>

      {state.step === "done" ? <Report name={state.name} report={state.report} /> : null}

      <section aria-labelledby="import-carries" className="mt-10">
        <h2 id="import-carries" className="display text-2xl">
          What SIXM supports today (admin)
        </h2>
        <ul className="mt-4 divide-y divide-border border-y border-border">
          {carries.map(({ item, status, note }) => (
            <li
              key={item}
              className="grid gap-2 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-6"
            >
              <div className="min-w-0"><p className="font-semibold">{item}</p><p className="mt-1 text-sm text-muted-foreground">{note}</p></div>
              <StatusBadge status={status} className="justify-self-start sm:justify-self-end" />
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-muted-foreground">Check the licence of every resource before you adapt it. SIXM is independent and is not affiliated with FiveM or Rockstar Games.</p>
      </section>
    </div>
  );
}
