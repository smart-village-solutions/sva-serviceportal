import { randomUUID } from "node:crypto";
import { readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { parseEnv } from "node:util";
import { configuredBus } from "../packages/bus/src/index.server.ts";
import { compareCase, message } from "../packages/bus/src/reference.ts";
import reference from "./bus-reference.json" with { type: "json" };
import { comparePublishedAreas } from "./sync-areas.ts";

const dir = process.env.PORTAL_MONITOR_DIR;
function key() {
  if (dir) return readFileSync("/run/portal-keys/PORTAL_BUS_KEY_HAVELLAND", "utf8").trim();
  return parseEnv(readFileSync(process.argv[2] ?? ".env.local", "utf8")).BUS_BB_CONNECTOR_API_KEY;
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
async function main() {
  const state = dir ? process.env.PORTAL_STATE_DIR : undefined;
  const total = reference.cases.length + (state ? 1 : 0);
  let changed = 0,
    failed = 0;
  function record(status: string) {
    if (status === "changed") changed++;
    if (status === "unavailable") failed++;
  }
  try {
    const bus = configuredBus({ BUS_DATA_MODE: "live", BUS_BB_CONNECTOR_API_KEY: key() });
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
  if (dir) {
    const tmp = join(dir, `${randomUUID()}.tmp`);
    writeFileSync(
      tmp,
      JSON.stringify({ timestamp: Math.floor(Date.now() / 1000), total, changed, failed }),
      { flag: "wx", mode: 0o600, flush: true },
    );
    renameSync(tmp, join(dir, "reference-status.json"));
  }
  process.exitCode = (changed ? 1 : 0) + (failed ? 2 : 0);
}
main().catch(() => {
  console.error("Referenzstatus konnte nicht gespeichert werden");
  process.exitCode = 2;
});
