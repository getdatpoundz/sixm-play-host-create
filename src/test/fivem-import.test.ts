// @vitest-environment node
import { deflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";

import { analyseImport, parseManifest, parseServerCfg, suggestedSeats } from "@/lib/fivem-import";
import { ZipError, readZipEntries, readZipText } from "@/lib/zip-reader";

const CFG = `
# My server
endpoint_add_tcp "0.0.0.0:30120"
sv_hostname "^1Los ^7Santos RP"
sets sv_projectName "Los Santos RP"
sv_maxclients 128
sv_licenseKey cfxk_SECRETVALUE
set mysql_connection_string "mysql://root:hunter2@localhost/db"
rcon_password hunter2
add_ace group.admin command allow
exec extra.cfg
ensure oxmysql
ensure [qb]
ensure missing_thing
start chat // system
`;

const files: Record<string, string> = {
  "srv/server.cfg": CFG,
  "srv/extra.cfg": "ensure cars\nsv_maxclients 48\n",
  "srv/resources/oxmysql/fxmanifest.lua": "fx_version 'cerulean'\ngame 'gta5'\nserver_script 'dist/build.js'",
  "srv/resources/[qb]/qb-core/fxmanifest.lua": "fx_version 'cerulean'\ngames { 'gta5' }\nshared_scripts { 'shared/main.lua', -- note\n '@oxmysql/lib/MySQL.lua' }\nclient_script 'client.lua'\ndependencies { 'oxmysql', '/server:5848', 'ox_lib' }\nui_page 'html/index.html'",
  "srv/resources/[qb]/qb-core/client.lua": "print('hi')",
  "srv/resources/[qb]/locked/fxmanifest.lua": "fx_version 'cerulean'\nclient_script 'c.lua'\nescrow_ignore { 'config.lua' }",
  "srv/resources/[qb]/locked/.fxap": "xx",
  "srv/resources/cars/__resource.lua": "--[[ old\nclient_script 'never.lua' ]]\ndata_file 'VEHICLE_METADATA_FILE' 'vehicles.meta'\nfiles { 'vehicles.meta' }",
  "srv/resources/cars/stream/car.yft": "x",
  "srv/resources/mlo/fxmanifest.lua": "this_is_a_map 'yes'",
  "srv/resources/mlo/stream/a.ymap": "x",
  "srv/resources/chat/fxmanifest.lua": "client_script 'cl.lua'",
  "srv/resources/data.sql": "create table x();",
  "srv/../../etc/passwd": "root",
};

const analyse = () =>
  analyseImport(
    Object.entries(files).map(([path, text]) => ({ path, size: text.length })),
    async (path) => files[path] ?? null,
  );

describe("server.cfg", () => {
  it("reads settings and started resources without keeping secret values", () => {
    const cfg = parseServerCfg(CFG);
    expect(cfg.hostname).toBe("Los Santos RP");
    expect(cfg.projectName).toBe("Los Santos RP");
    expect(cfg.maxClients).toBe(128);
    expect(cfg.started).toEqual(["oxmysql", "[qb]", "missing_thing", "chat"]);
    expect(cfg.secrets).toEqual(["sv_licensekey", "mysql_connection_string", "rcon_password"]);
    expect(cfg.permissionRules).toBe(1);
    expect(JSON.stringify(cfg)).not.toMatch(/hunter2|cfxk_/);
  });

  it("never suggests more seats than SIXM runs today", () => {
    expect(suggestedSeats(128)).toBe(32);
    expect(suggestedSeats(16)).toBe(16);
    expect(suggestedSeats(1)).toBe(2);
    expect(suggestedSeats(null)).toBeNull();
  });
});

describe("manifest", () => {
  it("reads declarations, ignores comments and version requirements", () => {
    const manifest = parseManifest(files["srv/resources/[qb]/qb-core/fxmanifest.lua"] ?? "");
    expect(manifest.scripts).toEqual(["shared/main.lua", "@oxmysql/lib/MySQL.lua", "client.lua"]);
    expect(manifest.dependencies).toEqual(["oxmysql", "ox_lib"]);
    expect(manifest.uiPage).toBe(true);
    expect(parseManifest(files["srv/resources/cars/__resource.lua"] ?? "").scripts).toEqual([]);
  });
});

describe("import report", () => {
  it("classifies resources by what SIXM can do with them today", async () => {
    const report = await analyse();
    const verdict = Object.fromEntries(report.resources.map((resource) => [resource.name, resource.verdict]));
    expect(verdict).toEqual({ oxmysql: "rewrite", "qb-core": "rewrite", locked: "escrowed", cars: "loader", mlo: "loader", chat: "builtin" });
    expect(report.counts).toEqual({ builtin: 1, escrowed: 1, rewrite: 2, loader: 2, empty: 0 });
    expect(report.frameworks).toEqual(["QBCore"]);
    expect(report.databases).toEqual(["oxmysql"]);
    expect(report.sqlFiles).toBe(1);
  });

  it("follows exec files, folder starts and reports what is missing", async () => {
    const report = await analyse();
    expect(report.config?.maxClients).toBe(48);
    expect(report.config?.suggestedSeats).toBe(32);
    expect(report.config?.startedMissing).toEqual(["missing_thing"]);
    const byName = Object.fromEntries(report.resources.map((resource) => [resource.name, resource]));
    expect(byName["qb-core"]?.started).toBe(true);
    expect(byName["cars"]?.started).toBe(true);
    expect(byName["mlo"]?.started).toBe(false);
    expect(byName["qb-core"]?.missing).toEqual(["ox_lib"]);
  });

  it("leaves out paths that point outside the folder and never reads them", async () => {
    const read: string[] = [];
    const report = await analyseImport(
      Object.entries(files).map(([path, text]) => ({ path, size: text.length })),
      async (path) => {
        read.push(path);
        return files[path] ?? null;
      },
    );
    expect(report.skipped).toBe(1);
    expect(read.some((path) => path.includes(".."))).toBe(false);
    // Only configuration and manifests are opened: no script, protected or game file.
    expect(read.every((path) => /\.cfg$|fxmanifest\.lua$|__resource\.lua$/.test(path))).toBe(true);
  });

  it("reports an empty selection honestly", async () => {
    const report = await analyseImport([{ path: "notes.txt", size: 3 }], async () => null);
    expect(report.config).toBeNull();
    expect(report.resources).toEqual([]);
  });
});

function zip(entries: { name: string; data: string; store?: boolean; encrypted?: boolean }[]): Blob {
  const parts: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  for (const { name, data, store, encrypted } of entries) {
    const raw = Buffer.from(data);
    const body = store ? raw : deflateRawSync(raw);
    const nameBytes = Buffer.from(name);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(encrypted ? 1 : 0, 6);
    local.writeUInt16LE(store ? 0 : 8, 8);
    local.writeUInt32LE(body.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(nameBytes.length, 26);
    const header = Buffer.alloc(46);
    header.writeUInt32LE(0x02014b50, 0);
    header.writeUInt16LE(encrypted ? 1 : 0, 8);
    header.writeUInt16LE(store ? 0 : 8, 10);
    header.writeUInt32LE(body.length, 20);
    header.writeUInt32LE(raw.length, 24);
    header.writeUInt16LE(nameBytes.length, 28);
    header.writeUInt32LE(offset, 42);
    parts.push(local, nameBytes, body);
    central.push(header, nameBytes);
    offset += 30 + nameBytes.length + body.length;
  }
  const directory = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(directory.length, 12);
  end.writeUInt32LE(offset, 16);
  return new Blob([new Uint8Array(Buffer.concat([...parts, directory, end]))]);
}

describe("ZIP reading", () => {
  it("lists entries and unpacks only what is asked for, up to the limit", async () => {
    const big = "a".repeat(200_000);
    const file = zip([
      { name: "srv/", data: "", store: true },
      { name: "srv/server.cfg", data: "sv_maxclients 64\n" },
      { name: "srv/stored.lua", data: "fx_version 'cerulean'", store: true },
      { name: "srv/big.lua", data: big },
      { name: "srv/secret.lua", data: "hidden", encrypted: true },
    ]);
    const { entries, truncated } = await readZipEntries(file, 100);
    expect(truncated).toBe(false);
    expect(entries.map((entry) => entry.path)).toEqual(["srv/server.cfg", "srv/stored.lua", "srv/big.lua", "srv/secret.lua"]);
    const [cfg, stored, large, secret] = entries;
    expect(await readZipText(file, cfg!, 1000)).toBe("sv_maxclients 64\n");
    expect(await readZipText(file, stored!, 1000)).toBe("fx_version 'cerulean'");
    expect((await readZipText(file, large!, 1000))?.length).toBe(1000);
    expect(await readZipText(file, secret!, 1000)).toBeNull();
  });

  it("stops at the entry limit and rejects files that are not ZIP archives", async () => {
    const file = zip([{ name: "a.txt", data: "1" }, { name: "b.txt", data: "2" }]);
    expect(await readZipEntries(file, 1)).toMatchObject({ truncated: true, entries: [{ path: "a.txt" }] });
    await expect(readZipEntries(new Blob(["not a zip at all, just text"]), 10)).rejects.toBeInstanceOf(ZipError);
  });
});
