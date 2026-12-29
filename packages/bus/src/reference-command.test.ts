import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test, vi } from "vitest";
import { checkReferences } from "../../../scripts/check-references.ts";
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
