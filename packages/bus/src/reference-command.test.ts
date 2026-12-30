import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test, vi } from "vitest";
import { checkReferences, referenceKey } from "../../../scripts/check-references.ts";
import { createBus } from "./index.server.ts";

test("Referenzprüfung unterscheidet technische Ausfälle von geänderten Daten", async ({
  onTestFinished,
}) => {
  const output = mkdtempSync(join(tmpdir(), "portal-monitor-"));
  onTestFinished(() => {
    rmSync(output, { recursive: true, force: true });
    vi.restoreAllMocks();
  });
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
  const status = () => JSON.parse(readFileSync(join(output, "reference-status.json"), "utf8"));
  const unavailable = () => {
    throw new Error("offline");
  };
  expect(await checkReferences(unavailable, output)).toBe(2);
  expect(status().failed).toBe(status().total);
  expect(status().changed).toBe(0);
  const fixture = () => createBus({ mode: "fixture" });
  expect(await checkReferences(fixture, output, join(output, "missing"))).toBe(3);
  expect(status().changed).toBeGreaterThan(0);
  expect(status().failed).toBeGreaterThan(0);
  expect(status().changed + status().failed).toBe(status().total);
});

test("Die lokale Referenzdatei bleibt im privaten Verzeichnis und folgt keinen Links", ({
  onTestFinished,
}) => {
  const temp = mkdtempSync(join(tmpdir(), "portal-key-"));
  const home = join(temp, "home");
  mkdirSync(home);
  vi.stubEnv("HOME", home);
  onTestFinished(() => {
    vi.unstubAllEnvs();
    rmSync(temp, { recursive: true, force: true });
  });
  const file = join(home, ".env.local");
  writeFileSync(file, "BUS_BB_CONNECTOR_API_KEY=fixture");
  expect(referenceKey(file)).toBe("fixture");
  expect(() => referenceKey(join(home, "other"))).toThrow();
  expect(() => referenceKey(join(temp, ".env.local"))).toThrow();
  const linked = join(home, "linked");
  mkdirSync(linked);
  symlinkSync(file, join(linked, ".env.local"));
  expect(() => referenceKey(join(linked, ".env.local"))).toThrow();
  symlinkSync(temp, join(home, "outside"));
  expect(() => referenceKey(join(home, "outside", ".env.local"))).toThrow();
  writeFileSync(file, "x".repeat(65537));
  expect(() => referenceKey(file)).toThrow();
});
