import { RUNTIME_MAX_SEATS } from "./servers";

// Static analysis of a FiveM server folder for the SIXM import report.
// Client-safe and pure: it reads file names plus server.cfg and resource manifests, and never runs,
// translates, uploads or opens protected resources. Bump the version whenever a verdict or rule changes.
export const MAPPING_VERSION = "Import mapping 1 · SIXM 0.20.65";
export const IMPORT_LIMITS = { entries: 60_000, manifests: 1_500, textBytes: 256 * 1024, configFiles: 8, rows: 300 } as const;

export type ImportEntry = { path: string; size: number };
/** Returns the start of a file as text, or null when it cannot be read. */
export type ReadText = (path: string) => Promise<string | null>;

export type Verdict = "builtin" | "escrowed" | "rewrite" | "loader" | "empty";
export const VERDICTS: Record<Verdict, { label: string; reason: string }> = {
  escrowed: { label: "Cannot be imported", reason: "Protected by FiveM asset escrow. The report did not open it; ask its creator for a SIXM version." },
  rewrite: { label: "Needs rewriting", reason: "SIXM RP has no public scripting interface yet, so FiveM scripts cannot run or be converted." },
  loader: { label: "Waits on SIXM", reason: "SIXM cannot load maps, interiors or vehicles from a server yet." },
  builtin: { label: "Not needed", reason: "A FiveM system resource. SIXM has its own equivalents." },
  empty: { label: "Nothing to import", reason: "The manifest lists no scripts or game files." },
};

const FIVEM_SYSTEM = new Set([
  "monitor", "chat", "spawnmanager", "sessionmanager", "sessionmanager-rdr3", "mapmanager", "basic-gamemode", "hardcap", "rconlog",
  "baseevents", "fivem", "webpack", "yarn", "fivem-map-skater", "fivem-map-hipster", "money", "money-fountain", "player-data",
  "playernames", "runcode", "webadmin", "example-loadscreen", "redm-map-one", "chat-theme-gtao", "txadmin",
]);
const FRAMEWORKS: Record<string, string> = {
  es_extended: "ESX", "qb-core": "QBCore", qbx_core: "Qbox", ox_core: "ox_core", vrp: "vRP", nd_core: "ND Core",
};
const DATABASE_DRIVERS = new Set(["oxmysql", "mysql-async", "ghmattimysql"]);
const SECRET = /licensekey|password|secret|token|api_?key|connection_string|webhook/i;
const MAP_FILES = new Set(["ymap", "ybn", "ytyp"]);
const ASSET_FILES = new Set(["ymap", "ybn", "ytyp", "ydr", "ydd", "ytd", "yft", "ymf", "ynv", "ycd", "awc"]);
const VEHICLE_FILES = new Set(["vehicles.meta", "handling.meta", "carvariations.meta", "carcols.meta", "vehiclelayouts.meta"]);

export type ServerCfg = {
  hostname: string;
  projectName: string;
  description: string;
  tags: string;
  locale: string;
  maxClients: number | null;
  /** Resources and [folders] started, in order. */
  started: string[];
  execs: string[];
  /** Names of settings that hold a secret. Their values are never kept. */
  secrets: string[];
  permissionRules: number;
};

function words(line: string): string[] {
  const out: string[] = [];
  for (const match of line.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)) {
    const bare = match[3];
    if (bare && (bare.startsWith("#") || bare.startsWith("//"))) break;
    out.push(match[1] ?? match[2] ?? bare ?? "");
  }
  return out;
}

const add = (list: string[], value: string) => {
  if (value && !list.includes(value)) list.push(value);
};

export function parseServerCfg(source: string, into?: ServerCfg): ServerCfg {
  const cfg: ServerCfg = into ?? {
    hostname: "", projectName: "", description: "", tags: "", locale: "", maxClients: null, started: [], execs: [], secrets: [], permissionRules: 0,
  };
  for (const raw of source.split(/\r?\n/)) {
    const parts = words(raw.trim());
    let command = (parts[0] ?? "").toLowerCase();
    if (!command) continue;
    let args = parts.slice(1);
    if (["set", "sets", "setr", "seta"].includes(command)) {
      command = (args[0] ?? "").toLowerCase();
      args = args.slice(1);
    }
    const value = args[0] ?? "";
    if (command === "ensure" || command === "start") add(cfg.started, value);
    else if (command === "exec") add(cfg.execs, value);
    else if (command === "add_ace" || command === "add_principal") cfg.permissionRules += 1;
    else if (SECRET.test(command)) add(cfg.secrets, command);
    else if (command === "sv_hostname") cfg.hostname = value.replace(/\^\d/g, "").trim().slice(0, 120);
    else if (command === "sv_projectname") cfg.projectName = value.replace(/\^\d/g, "").trim().slice(0, 120);
    else if (command === "sv_projectdesc") cfg.description = value.replace(/\^\d/g, "").trim().slice(0, 300);
    else if (command === "tags") cfg.tags = value.slice(0, 200);
    else if (command === "locale") cfg.locale = value.slice(0, 20);
    else if (command === "sv_maxclients") {
      const count = Number.parseInt(value, 10);
      if (Number.isInteger(count) && count > 0 && count <= 4096) cfg.maxClients = count;
    }
  }
  return cfg;
}

export type Manifest = {
  games: string[];
  scripts: string[];
  dependencies: string[];
  dataFiles: string[];
  uiPage: boolean;
  loadscreen: boolean;
  isMap: boolean;
  version: string;
};

const quoted = (value: string) => Array.from(value.matchAll(/'([^'\n]*)'|"([^"\n]*)"/g), (match) => match[1] ?? match[2] ?? "");

/** Reads the declarations of an fxmanifest.lua or __resource.lua as text. Nothing is executed. */
export function parseManifest(source: string): Manifest {
  const manifest: Manifest = { games: [], scripts: [], dependencies: [], dataFiles: [], uiPage: false, loadscreen: false, isMap: false, version: "" };
  const code = source.replace(/--\[\[[\s\S]*?\]\]/g, "").replace(/--[^\n]*/g, "");
  for (const match of code.matchAll(/\b([a-z_][a-z0-9_]*)\s*\(?\s*(\{[^}]*\}|'[^'\n]*'|"[^"\n]*")/gi)) {
    const key = (match[1] ?? "").toLowerCase();
    const values = quoted(match[2] ?? "");
    const first = values[0] ?? "";
    if (key === "game" || key === "games") values.forEach((value) => add(manifest.games, value.toLowerCase()));
    else if (/^(client|server|shared)_scripts?$/.test(key)) {
      for (const value of values) {
        add(manifest.scripts, value);
        const other = /^@([^/]+)\//.exec(value);
        if (other?.[1]) add(manifest.dependencies, other[1]);
      }
    } else if (key === "dependency" || key === "dependencies") {
      // Entries such as "/server:5848" or "/onesync" are FiveM version requirements, not resources.
      values.filter((value) => !value.startsWith("/")).forEach((value) => add(manifest.dependencies, value));
    } else if (key === "data_file") add(manifest.dataFiles, first);
    else if (key === "ui_page") manifest.uiPage = true;
    else if (key === "loadscreen") manifest.loadscreen = true;
    else if (key === "this_is_a_map") manifest.isMap = first.toLowerCase() === "yes";
    else if (key === "version") manifest.version = first.slice(0, 30);
  }
  return manifest;
}

export type ResourceReport = {
  name: string;
  path: string;
  files: number;
  bytes: number;
  kinds: string[];
  scripts: number;
  dependencies: string[];
  missing: string[];
  started: boolean;
  verdict: Verdict;
};

export type ImportReport = {
  mappingVersion: string;
  files: number;
  bytes: number;
  /** Paths left out because they pointed outside the folder. */
  skipped: number;
  /** True when a size limit cut the analysis short. */
  truncated: boolean;
  config: null | (ServerCfg & { path: string; suggestedSeats: number | null; startedMissing: string[] });
  resources: ResourceReport[];
  counts: Record<Verdict, number>;
  frameworks: string[];
  databases: string[];
  sqlFiles: number;
  languages: { lua: number; javascript: number; csharp: number };
};

/** Seats SIXM can offer for a FiveM slot count: never more than the current runtime supports. */
export function suggestedSeats(maxClients: number | null): number | null {
  return maxClients === null ? null : Math.max(2, Math.min(RUNTIME_MAX_SEATS, maxClients));
}

function cleanPath(raw: string): string | null {
  const parts = raw.replace(/\\/g, "/").split("/").filter((part) => part !== "" && part !== ".");
  return parts.includes("..") || !parts.length ? null : parts.join("/");
}

const dirOf = (path: string) => (path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : "");
const baseOf = (path: string) => path.slice(path.lastIndexOf("/") + 1);
const extOf = (name: string) => (name.includes(".") ? name.slice(name.lastIndexOf(".") + 1).toLowerCase() : "");

export async function analyseImport(input: ImportEntry[], readText: ReadText): Promise<ImportReport> {
  let skipped = 0;
  let truncated = input.length > IMPORT_LIMITS.entries;
  const entries: { path: string; raw: string; size: number }[] = [];
  for (const entry of input.slice(0, IMPORT_LIMITS.entries)) {
    const path = cleanPath(entry.path);
    if (path === null) skipped += 1;
    else entries.push({ path, raw: entry.path, size: Number.isFinite(entry.size) ? Math.max(0, entry.size) : 0 });
  }
  const rawByPath = new Map(entries.map((entry) => [entry.path.toLowerCase(), entry.raw]));
  const read = async (path: string) => {
    const raw = rawByPath.get(path.toLowerCase());
    return raw === undefined ? null : readText(raw);
  };

  // Resources: every folder holding a manifest. fxmanifest.lua wins over the older __resource.lua.
  const manifestPaths = new Map<string, string>();
  for (const { path } of entries) {
    const base = baseOf(path).toLowerCase();
    if (base !== "fxmanifest.lua" && base !== "__resource.lua") continue;
    const dir = dirOf(path);
    if (base === "fxmanifest.lua" || !manifestPaths.has(dir)) manifestPaths.set(dir, path);
  }
  if (manifestPaths.size > IMPORT_LIMITS.manifests) truncated = true;

  type Working = ResourceReport & { manifest: Manifest; escrowed: boolean; maps: boolean; assets: boolean; vehicles: boolean };
  const byDir = new Map<string, Working>();
  for (const dir of Array.from(manifestPaths.keys()).slice(0, IMPORT_LIMITS.manifests)) {
    byDir.set(dir, {
      name: baseOf(dir) || "(top folder)", path: dir, files: 0, bytes: 0, kinds: [], scripts: 0, dependencies: [], missing: [], started: false,
      verdict: "empty", manifest: parseManifest(""), escrowed: false, maps: false, assets: false, vehicles: false,
    });
  }

  let bytes = 0;
  let sqlFiles = 0;
  for (const entry of entries) {
    bytes += entry.size;
    const base = baseOf(entry.path).toLowerCase();
    const ext = extOf(base);
    if (ext === "sql") sqlFiles += 1;
    let dir = dirOf(entry.path);
    let owner = byDir.get(dir);
    while (!owner && dir) {
      dir = dirOf(dir);
      owner = byDir.get(dir);
    }
    if (!owner) continue;
    owner.files += 1;
    owner.bytes += entry.size;
    if (ext === "fxap") owner.escrowed = true;
    if (MAP_FILES.has(ext)) owner.maps = true;
    if (ASSET_FILES.has(ext)) owner.assets = true;
    if (VEHICLE_FILES.has(base)) owner.vehicles = true;
  }

  const languages = { lua: 0, javascript: 0, csharp: 0 };
  for (const [dir, resource] of byDir) {
    const path = manifestPaths.get(dir);
    const text = path ? await read(path) : null;
    const manifest = parseManifest(text ?? "");
    resource.manifest = manifest;
    resource.scripts = manifest.scripts.length;
    resource.dependencies = manifest.dependencies;
    if (manifest.dataFiles.some((type) => /VEHICLE|HANDLING|CARCOLS/i.test(type))) resource.vehicles = true;
    if (manifest.isMap) resource.maps = true;
    for (const script of manifest.scripts) {
      const ext = extOf(script);
      if (ext === "lua") languages.lua += 1;
      else if (ext === "js") languages.javascript += 1;
      else if (ext === "dll") languages.csharp += 1;
    }
    if (resource.scripts) resource.kinds.push("Scripts");
    if (manifest.uiPage) resource.kinds.push("Interface");
    if (manifest.loadscreen) resource.kinds.push("Loading screen");
    if (resource.vehicles) resource.kinds.push("Vehicles");
    if (resource.maps) resource.kinds.push("Map or interior");
    if (resource.assets && !resource.maps && !resource.vehicles) resource.kinds.push("Game assets");
    const system = FIVEM_SYSTEM.has(resource.name.toLowerCase());
    resource.verdict = system ? "builtin" : resource.escrowed ? "escrowed" : resource.scripts || manifest.uiPage || manifest.loadscreen ? "rewrite" : resource.assets || resource.vehicles || resource.maps ? "loader" : "empty";
  }

  const names = new Set(Array.from(byDir.values(), (resource) => resource.name.toLowerCase()));
  for (const resource of byDir.values()) {
    resource.missing = resource.dependencies.filter((name) => !names.has(name.toLowerCase()) && !FIVEM_SYSTEM.has(name.toLowerCase()));
  }

  // server.cfg: the one closest to the top, plus the files it runs with "exec".
  const cfgPath = entries
    .map((entry) => entry.path)
    .filter((path) => baseOf(path).toLowerCase() === "server.cfg")
    .sort((a, b) => a.split("/").length - b.split("/").length || a.localeCompare(b))[0];
  let config: ImportReport["config"] = null;
  if (cfgPath !== undefined) {
    const cfg = parseServerCfg((await read(cfgPath)) ?? "");
    const root = dirOf(cfgPath);
    for (let index = 0; index < cfg.execs.length && index < IMPORT_LIMITS.configFiles; index += 1) {
      const target = cleanPath(`${root}/${cfg.execs[index] ?? ""}`);
      const text = target ? await read(target) : null;
      if (text) parseServerCfg(text, cfg);
    }
    const folders = new Set(cfg.started.filter((name) => name.startsWith("[")).map((name) => name.toLowerCase()));
    const started = new Set(cfg.started.map((name) => name.toLowerCase()));
    for (const resource of byDir.values()) {
      resource.started = started.has(resource.name.toLowerCase()) || resource.path.toLowerCase().split("/").some((part) => folders.has(part));
    }
    config = {
      ...cfg,
      path: cfgPath,
      suggestedSeats: suggestedSeats(cfg.maxClients),
      startedMissing: cfg.started.filter((name) => !name.startsWith("[") && !names.has(name.toLowerCase()) && !FIVEM_SYSTEM.has(name.toLowerCase())),
    };
  }

  const counts: Record<Verdict, number> = { builtin: 0, escrowed: 0, rewrite: 0, loader: 0, empty: 0 };
  const resources: ResourceReport[] = [];
  const frameworks: string[] = [];
  const databases: string[] = [];
  for (const { name, path, files, bytes: size, kinds, scripts, dependencies, missing, started, verdict } of byDir.values()) {
    counts[verdict] += 1;
    resources.push({ name, path, files, bytes: size, kinds, scripts, dependencies, missing, started, verdict });
    const key = name.toLowerCase();
    const framework = FRAMEWORKS[key];
    if (framework) add(frameworks, framework);
    if (DATABASE_DRIVERS.has(key)) add(databases, name);
  }
  resources.sort((a, b) => a.name.localeCompare(b.name));

  return { mappingVersion: MAPPING_VERSION, files: entries.length, bytes, skipped, truncated, config, resources, counts, frameworks, databases, sqlFiles, languages };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value >= 100 ? Math.round(value) : value.toFixed(1)} ${units[unit] ?? "GB"}`;
}
