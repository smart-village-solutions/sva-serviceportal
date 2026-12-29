import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test, vi } from "vitest";
import demo from "../../contracts/v1/examples/local.json" with { type: "json" };
import { runConfig } from "../../scripts/portal-config.ts";
import { check, status } from "./state.ts";

test("Beide Vorlagen ergeben einzeln gültige Pakete und überschreiben keine vorhandene Konfiguration", ({
  onTestFinished,
}) => {
  const dir = mkdtempSync(join(tmpdir(), "portal-init-"));
  onTestFinished(() => rmSync(dir, { recursive: true, force: true }));
  for (const id of ["havelland", "musterstadt"]) {
    const output = join(dir, id);
    runConfig(["init", id, output]);
    expect(check(output)[0]?.config.portalId).toBe(id);
    expect(() => runConfig(["init", id, output])).toThrow();
  }
});
test("Migration ordnet Gebietslisten der Portal-ID zu und erkennt verwaiste Listen", ({
  onTestFinished,
}) => {
  const dir = mkdtempSync(join(tmpdir(), "portal-migrate-"));
  onTestFinished(() => rmSync(dir, { recursive: true, force: true }));
  const input = join(dir, "input");
  mkdirSync(input);
  writeFileSync(join(input, "demo.json"), JSON.stringify(demo));
  writeFileSync(join(input, "areas.json"), JSON.stringify({ demo: { "902": "Dorf" } }));
  const output = join(dir, "output");
  runConfig(["migrate", input, output]);
  expect(check(output)[0]?.config.areas).toMatchObject({ "902": "Dorf" });
  writeFileSync(join(input, "areas.json"), JSON.stringify({ other: {} }));
  expect(() => runConfig(["migrate", input, join(dir, "other")])).toThrow("Unbekannte Portal-ID");
});

test("Aktivierung, Status und Rücknahme erfordern einen gültigen Betriebsordner", ({
  onTestFinished,
}) => {
  const dir = mkdtempSync(join(tmpdir(), "portal-commands-"));
  onTestFinished(() => {
    rmSync(dir, { recursive: true, force: true });
    vi.restoreAllMocks();
  });
  const report = vi.spyOn(console, "table").mockImplementation(() => {});
  const output = join(dir, "out");
  const state = join(dir, "state");
  expect(() => runConfig(["init", "unknown", output])).toThrow("Beispiel unbekannt");
  runConfig(["init", "musterstadt", output]);
  runConfig(["check", output]);
  expect(() => runConfig(["activate", output])).toThrow("PORTAL_STATE_DIR");
  runConfig(["activate", output], state);
  runConfig(["status"], state);
  expect(report).toHaveBeenLastCalledWith(status(state));
  expect(() => runConfig(["rollback"], state)).toThrow("Kein vorheriger Stand");
  expect(() => runConfig(["status", "extra"], state)).toThrow("PORTAL_STATE_DIR");
});
