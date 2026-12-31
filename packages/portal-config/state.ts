import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";
import {
  closeSync,
  existsSync,
  fsyncSync,
  mkdirSync,
  openSync,
  renameSync,
  rmdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { type Bundle, json, readPackages, snapshot } from "./bundles.ts";
import { digest } from "./images.ts";
import { createRegistry, loadRegistry } from "./server.ts";

type Registry = ReturnType<typeof createRegistry>;
type Index = { active: string; previous?: string; highest: Record<string, number> };
function registry(data: Bundle[]) {
  const resolve = createRegistry(
    data.map((x) => x.config),
    {},
    data.map((x) => x.assets),
  );
  return Object.assign(resolve, {
    portals: data.map(({ config: { portalId, version, domains } }) => ({
      portalId,
      version,
      domains,
    })),
  });
}
export function check(dir: string) {
  const data = readPackages(dir);
  registry(data);
  return data;
}
function write(dir: string, name: string, data: string) {
  if (Buffer.byteLength(data) > 64 * 1024 * 1024) throw new Error("Stand größer als 64 MiB");
  const temp = join(dir, `${randomUUID()}.tmp`);
  writeFileSync(temp, data, { flag: "wx", mode: 0o600, flush: true });
  renameSync(temp, join(dir, name));
  const fd = openSync(dir, "r");
  try {
    fsyncSync(fd);
  } finally {
    closeSync(fd);
  }
}
function index(dir: string): Index {
  return json(join(dir, "active.json"));
}
export function status(dir: string) {
  const data = snapshot(dir, index(dir).active);
  registry(data);
  return data.map(({ config }) => ({
    portalId: config.portalId,
    version: config.version,
    domains: config.domains,
  }));
}
function checkVersions(
  data: Bundle[],
  current: Bundle[],
  history: Index["highest"] | undefined,
  rollback: boolean,
) {
  const highest = new Map(Object.entries(history ?? {}));
  const existing = new Map(current.map((item) => [item.config.portalId, item]));
  for (const item of data) {
    const id = String(item.config.portalId);
    const old = existing.get(id);
    const last = highest.get(id) ?? 0;
    if (old && isDeepStrictEqual(old, item)) continue;
    if (rollback) item.config.version = last + 1;
    const version = Number(item.config.version);
    if (version <= last) throw new Error(`${id}: Inhaltsversion muss größer als ${last} sein`);
    highest.set(id, version);
  }
  return Object.fromEntries(highest);
}
export function activate(dir: string, source?: string) {
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const lock = join(dir, ".busy");
  mkdirSync(lock);
  try {
    const prev = existsSync(join(dir, "active.json")) ? index(dir) : undefined;
    const current = prev ? snapshot(dir, prev.active) : [];
    if (source === undefined && !prev?.previous) throw new Error("Kein vorheriger Stand");
    const data = source === undefined ? snapshot(dir, prev?.previous ?? "") : check(source);
    const highest = checkVersions(data, current, prev?.highest, source === undefined);
    if (isDeepStrictEqual(data, current)) return;
    registry(data);
    const body = JSON.stringify(data);
    const active = digest(body);
    write(dir, `${active}.json`, body);
    write(dir, "active.json", JSON.stringify({ active, previous: prev?.active, highest }));
  } finally {
    rmdirSync(lock);
  }
}

const context = new AsyncLocalStorage<Registry>();
function runtime(dir: string | undefined, legacy: string | undefined) {
  if (dir === undefined) {
    try {
      const loadOnce = loadRegistry(legacy);
      return () => loadOnce;
    } catch {
      return () => undefined;
    }
  }
  if (!dir.trim() || legacy !== undefined) return () => undefined;
  let id = "",
    cached: Registry | undefined;
  return () => {
    try {
      const stat = statSync(join(dir, "active.json"), { bigint: true });
      const key = `${stat.ino}-${stat.mtimeNs}`;
      if (key !== id) {
        const meta = index(dir);
        const next = registry(snapshot(dir, meta.active));
        cached = next;
        id = key;
      }
    } catch {
      if (!cached) {
        try {
          cached = registry(snapshot(dir, index(dir).previous ?? ""));
        } catch {
          return;
        }
      }
    }
    return cached;
  };
}

export function createRuntime(dir: string | undefined, legacy: string | undefined) {
  const get = runtime(dir, legacy);
  if (dir) Reflect.set(globalThis, Symbol.for("portal.registry"), get);
  return {
    resolve: (host: string | null | undefined) => (context.getStore() ?? get())?.(host),
    run<T>(handler: () => T, unavailable: () => T) {
      const current = get();
      return current ? context.run(current, handler) : unavailable();
    },
  };
}
