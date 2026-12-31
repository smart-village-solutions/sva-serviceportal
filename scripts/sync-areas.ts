import { readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { configuredBus } from "../packages/bus/src/config.server.ts";
import { BusError } from "../packages/bus/src/transport.server.ts";
import { json, snapshot } from "../packages/portal-config/bundles.ts";
import portal from "../packages/portal-config/preview.json" with { type: "json" };
import current from "../packages/portal-config/preview-areas.json" with { type: "json" };
import parents from "../packages/portal-config/preview-parents.json" with { type: "json" };
import mapping from "./havelland-ags.json" with { type: "json" };

type Lookup = ReturnType<typeof configuredBus>["areas"];
type Area = Awaited<ReturnType<Lookup>>["items"][number];
type Labels = Record<string, string>;
type Snapshot = { areas: Labels; parents: Labels };
type RecordArea = { ags?: string; name: string; kind: string; parent: string };

function readArea(row: Area): RecordArea {
  const kind =
    row.areaType && typeof row.areaType === "object" && "name" in row.areaType && row.areaType.name;
  const parent =
    row.parent && typeof row.parent === "object" && "refId" in row.parent && row.parent.refId;
  if (typeof kind !== "string" || typeof parent !== "string" || !/^\d{1,20}$/.test(parent))
    throw new Error(`Gebietstyp oder Eltern-ID fehlt bei ${row.id}`);
  return { name: row.name, kind, parent, ags: row.ags };
}

function query(label: string) {
  const term = label.replace(/^(Gesamtes|Amt|Gemeinde|Stadt) /, "").split(/[\s/-]/)[0];
  if (!term) throw new Error("Gebietsname fehlt");
  return term;
}

function mergeArea(rows: Map<string, RecordArea>, seen: Set<string>, item: Area) {
  if (seen.has(item.id)) throw new Error(`Überlappende Suchseiten für Gebiet ${item.id}`);
  seen.add(item.id);
  const value = readArea(item);
  const previous = rows.get(item.id);
  if (previous && !isDeepStrictEqual(previous, value))
    throw new Error(`Widersprüchliche Gebiets-ID ${item.id}`);
  rows.set(item.id, value);
}
async function collect(lookup: Lookup, terms: Set<string>) {
  const rows = new Map<string, RecordArea>();
  for (const term of terms) {
    let offset = 0;
    let size: number | undefined;
    const seen = new Set<string>();
    do {
      const { items, total } = await lookup(term, offset, 500);
      size ??= total;
      if (total !== size || !items.length || offset + items.length > total || total > 50000)
        throw new Error("Unvollständige Gebietssuche");
      for (const item of items) mergeArea(rows, seen, item);
      offset += items.length;
    } while (offset < size);
  }
  return rows;
}

function addOffices(rows: Map<string, RecordArea>, root: string, result: Snapshot) {
  const offices = new Set<string>();
  for (const [id, entry] of rows) {
    if (entry.kind === "Amt" && entry.parent === root) {
      offices.add(id);
      result.areas[id] = `Amt ${entry.name}`;
    }
  }
  return offices;
}
function project(rows: Map<string, RecordArea>, root: string, towns: Set<string>) {
  const district = rows.get(root);
  if (district?.kind !== "Landkreis" || district.parent === root || towns.has(district.parent))
    throw new Error("Landkreis fehlt");
  const result: Snapshot = { areas: { [root]: `Gesamtes ${district.name}` }, parents: {} };
  const offices = addOffices(rows, root, result);
  for (const id of towns) {
    const town = rows.get(id);
    if (!town || !["Stadt", "Gemeinde"].includes(town.kind))
      throw new Error(`Kartenbezug fehlt für ${id}`);
    if (town.parent !== root) {
      if (!offices.has(town.parent)) throw new Error(`Kreiszuordnung fehlt für ${id}`);
      result.parents[id] = town.parent;
    }
    result.areas[id] =
      rows.get(town.parent)?.name === town.name ? `${town.kind} ${town.name}` : town.name;
  }
  return addVillages(rows, root, towns, offices, result);
}

function addVillages(
  rows: Map<string, RecordArea>,
  root: string,
  towns: Set<string>,
  offices: Set<string>,
  result: Snapshot,
) {
  for (const [id, entry] of rows) {
    if (towns.has(entry.parent)) {
      if (entry.kind !== "Ortsteil") throw new Error(`Unbekannte Gebietsebene ${id}`);
      result.parents[id] = entry.parent;
      result.areas[id] = `${entry.name} (${rows.get(entry.parent)?.name})`;
    } else if (
      !towns.has(id) &&
      !offices.has(id) &&
      (entry.parent === root || offices.has(entry.parent))
    ) {
      throw new Error(`Kartenzuordnung prüfen für ${id}`);
    }
  }
  return result;
}

export async function syncAreas(
  lookup: Lookup,
  root: string,
  ids: string[],
  labels: Labels,
  byCode?: Labels,
) {
  const towns = new Set(ids);
  if (towns.size !== ids.length || !towns.size || towns.has(root))
    throw new Error("Fehlerhafte Kartenzuordnung");
  const seeds = [
    root,
    ...ids,
    ...Object.keys(labels).filter((id) => labels[id]?.startsWith("Amt ")),
  ];
  const terms = new Set(seeds.map((id) => query(labels[id] ?? "")));
  const rows = await collect(lookup, terms);
  for (const [code, id] of Object.entries(byCode ?? {})) {
    if (rows.get(id)?.ags !== code) throw new Error(`Gemeindeschlüssel prüfen für ${id}`);
  }
  const result = project(rows, root, towns);
  // Die Suche ist kein vollständiger Gebietsexport. Fehlende Treffer dürfen keine Löschung auslösen.
  const missing = Object.keys(labels).filter((id) => !Object.hasOwn(result.areas, id));
  if (missing.length) throw new Error(`Fehlende Gebiete manuell prüfen: ${missing.join(", ")}`);
  return result;
}

// Vergleich mit der veröffentlichten Fassung. Der Monitor hat keine Schreibrechte im Paket.
export async function comparePublishedAreas(lookup: Lookup, dir: string) {
  const key = json(join(dir, "active.json")).active;
  const config = snapshot(dir, key).find((x) => x.config.portalId === "havelland")?.config;
  if (config?.defaultAreaId !== portal.defaultAreaId) throw new Error("Pilotpaket fehlt");
  const expected = { areas: config.areas as Labels, parents: config.parents as Labels };
  const actual = await syncAreas(
    lookup,
    portal.defaultAreaId,
    Object.values(mapping),
    expected.areas,
    mapping,
  );
  if (json(join(dir, "active.json")).active !== key)
    throw new Error("Paketwechsel während Gebietsprüfung");
  return isDeepStrictEqual(actual, expected);
}
export function replaceFiles(snapshot: Snapshot, dir: string | undefined) {
  const target = (key: string) =>
    dir
      ? pathToFileURL(join(dir, `${key}.json`))
      : new URL(`../packages/portal-config/preview-${key}.json`, import.meta.url);
  const files = (["areas", "parents"] as const).map((key) => ({
    path: target(key),
    tmp: target(`${key}.${process.pid}`),
    before: readFileSync(target(key)),
    content: `${JSON.stringify(snapshot[key], null, 2)}\n`,
  }));
  const staged = new Set<URL>();
  const changed = [];
  try {
    for (const file of files) {
      writeFileSync(file.tmp, file.content, { flag: "wx" });
      staged.add(file.tmp);
    }
    for (const file of files) {
      renameSync(file.tmp, file.path);
      staged.delete(file.tmp);
      changed.push(file);
    }
  } catch (error) {
    for (const file of changed) writeFileSync(file.path, file.before);
    throw error;
  } finally {
    for (const path of staged) unlinkSync(path);
  }
}

function source(dir?: string) {
  if (!dir)
    return {
      root: portal.defaultAreaId,
      ids: Object.values(mapping),
      areas: current,
      parents,
      key: process.env.BUS_BB_CONNECTOR_API_KEY,
    };
  const config = json(join(dir, "portal.json"));
  if (!/^[a-z][a-z0-9-]{0,62}$/.test(config.portalId)) throw new Error("Portal-ID prüfen");
  const ids: string[] = json(join(dir, "maps.json")).geometry.shapes.map(
    (row: { id: string }) => row.id,
  );
  const key = process.env[`PORTAL_BUS_KEY_${config.portalId.toUpperCase().replaceAll("-", "_")}`];
  return {
    root: String(config.defaultAreaId),
    ids,
    areas: json(join(dir, "areas.json")),
    parents: json(join(dir, "parents.json")),
    key,
  };
}
export function syncOptions(args: readonly string[]) {
  const options = [...args];
  let dir: string | undefined;
  if (options[0] === "--package") {
    const path = options[1];
    if (!path || path.startsWith("--")) throw new Error("Paketordner fehlt");
    dir = resolve(path);
    options.splice(0, 2);
  }
  if (options.length > 1 || (options.length === 1 && options[0] !== "--write"))
    throw new Error("Aufruf mit [--package ORDNER] [--write]");
  return { dir, write: options[0] === "--write" };
}
async function main() {
  const { dir, write } = syncOptions(process.argv.slice(2));
  const { ids, root, areas, key, parents } = source(dir);
  const bus = configuredBus({ BUS_DATA_MODE: "live", BUS_BB_CONNECTOR_API_KEY: key });
  const next = await syncAreas(bus.areas, root, ids, areas, dir ? undefined : mapping);
  const offices = Object.values(next.areas).filter((label) => label.startsWith("Amt ")).length;
  console.log(
    ids.length,
    "Gemeinden,",
    offices,
    "Ämter,",
    Object.keys(next.areas).length - 1 - offices - ids.length,
    "Ortsteile",
  );
  if (isDeepStrictEqual({ areas, parents }, next)) {
    console.log("Gebietsstand stimmt überein.");
  } else if (write) {
    replaceFiles(next, dir);
    console.log("Gebiete lokal aktualisiert. Änderungen und Karte prüfen.");
  } else {
    console.warn("Gebietsstand weicht ab. Für ein lokales Update mit --write ausführen.");
    process.exitCode = 2;
  }
}

if (import.meta.main) {
  try {
    await main();
  } catch (error) {
    let reason = "Dateien prüfen.";
    if (error instanceof BusError) reason = error.kind;
    else if (error instanceof Error && error.constructor === Error) reason = error.message;
    console.error("Gebietsabgleich abgebrochen.", reason);
    process.exitCode = 1;
  }
}
