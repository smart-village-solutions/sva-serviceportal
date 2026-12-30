import { randomUUID } from "node:crypto";
import {
  closeSync,
  constants,
  fstatSync,
  openSync,
  readFileSync,
  realpathSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { parseEnv } from "node:util";
import { configuredBus } from "../packages/bus/src/index.server.ts";
import { compareCase, message } from "../packages/bus/src/reference.ts";
import reference from "./bus-reference.json" with { type: "json" };
import { comparePublishedAreas } from "./sync-areas.ts";

const dir = process.env.PORTAL_MONITOR_DIR;
export function referenceKey(file = ".env.local") {
  const local = resolve(".env.local");
  const path = resolve(file);
  if (path !== local && (!isAbsolute(file) || basename(file) !== ".env.local"))
    throw Error("Ungültige Referenzdatei");
  const root = realpathSync(dirname(path));
  if (path !== local) {
    const fromHome = relative(realpathSync(homedir()), root);
    if (fromHome === ".." || fromHome.startsWith(`..${sep}`) || isAbsolute(fromHome))
      throw Error("Ungültiges Referenzverzeichnis");
  }
  const fd = openSync(
    join(root, ".env.local"),
    constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK,
  );
  try {
    const stat = fstatSync(fd);
    if (!stat.isFile() || stat.uid !== process.getuid?.() || stat.size > 65536)
      throw Error("Ungültige Referenzdatei");
    return parseEnv(readFileSync(fd, "utf8")).BUS_BB_CONNECTOR_API_KEY;
  } finally {
    closeSync(fd);
  }
}
function key() {
  if (dir) return readFileSync("/run/portal-keys/PORTAL_BUS_KEY_HAVELLAND", "utf8").trim();
  return referenceKey(process.argv[2]);
}
async function areaStatus(bus: ReturnType<typeof configuredBus>, state: string) {
  try {
    const match = await comparePublishedAreas(async (...params) => {
      await wait(1100);
      return bus.areas(...params);
    }, state);
    console.log("Gebietsabgleich", match ? "OK" : "Abweichung");
    return match ? "ok" : "changed";
  } catch {
    console.error("Gebietsabgleich unvollständig · Paket und BUS prüfen");
    return "unavailable";
  }
}
function writeStatus(dir: string, counts: { total: number; changed: number; failed: number }) {
  const tmp = join(dir, `${randomUUID()}.tmp`);
  writeFileSync(tmp, JSON.stringify({ timestamp: Math.floor(Date.now() / 1000), ...counts }), {
    flag: "wx",
    mode: 0o600,
    flush: true,
  });
  renameSync(tmp, join(dir, "reference-status.json"));
}
function referenceExitCode(changed: number, failed: number) {
  return (changed ? 1 : 0) + (failed ? 2 : 0);
}
export async function checkReferences(
  connect: () => ReturnType<typeof configuredBus>,
  output?: string,
  state?: string,
) {
  const total = reference.cases.length + Number(Boolean(state));
  let changed = 0,
    failed = 0;
  function record(status: string) {
    if (status === "changed") changed++;
    if (status === "unavailable") failed++;
  }
  try {
    const bus = connect();
    console.log(new Date().toISOString(), "Referenz", reference.date);
    for (const entry of reference.cases) {
      const result = await compareCase(bus, entry);
      console.log(entry.service, entry.area, message(result));
      record(result.status);
    }
    if (state) record(await areaStatus(bus, state));
  } catch {
    console.error(new Date().toISOString(), "Technische Störung · Konfiguration prüfen");
    failed = total - changed;
  }
  if (output) writeStatus(output, { total, changed, failed });
  return referenceExitCode(changed, failed);
}
if (import.meta.main) {
  try {
    process.exitCode = await checkReferences(
      () => configuredBus({ BUS_DATA_MODE: "live", BUS_BB_CONNECTOR_API_KEY: key() }),
      dir,
      dir ? process.env.PORTAL_STATE_DIR : undefined,
    );
  } catch {
    console.error("Referenzstatus konnte nicht gespeichert werden");
    process.exitCode = 2;
  }
}
