import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";
import demo from "../../contracts/v1/examples/local.json" with { type: "json" };
import preview from "./preview.json" with { type: "json" };
import { createRegistry, loadRegistry } from "./server.ts";

test("Einzelbetrieb kennt keine Ersatzdomain", () => {
  const resolve = loadRegistry(undefined);
  expect(resolve("localhost:5173")?.view.defaultAreaId).toBe("10547");
  expect(resolve("demo.example")).toBeUndefined();
});
test("Zwei Portale mit eigenen Gebieten und Schlüsseln", () => {
  const resolve = createRegistry([preview, demo], { demo: { "902": "Ort" } });
  const b = resolve("DEMO.EXAMPLE:443");
  expect(b?.keyName).toBe("PORTAL_BUS_KEY_DEMO");
  expect(b?.view.areas).toEqual({ "901": "Beispielstadt", "902": "Ort" });
  expect(resolve("localhost")?.view.areas).not.toHaveProperty("902");
  expect(b?.view).not.toHaveProperty("feedbackEmail");
});
test("Nur exakte Hosts", () => {
  const resolve = createRegistry([demo]);
  for (const value of [
    null,
    undefined,
    "",
    "demo.example.",
    "demo.example:0",
    "demo.example:65536",
    "demo.example:abc",
    "demo.example/",
    "demo.example,localhost",
    "other.demo.example",
    "demo.example@localhost",
    "demo.example.test",
    " demo.example",
  ])
    expect(resolve(value)).toBeUndefined();
});
test("Ungültige Konfigurationen sperren die gesamte Zuordnung", () => {
  for (const data of [
    [],
    [demo, demo],
    [demo, { ...preview, domains: demo.domains }],
    [demo, { ...preview, css: "x" }],
  ])
    expect(() => createRegistry(data)).toThrow();
  expect(() => createRegistry([demo], { demo: { bad: "Ort" } })).toThrow();
  expect(() => createRegistry([demo], { other: { "123": "Ort" } })).toThrow();
});
test("Explizite Dateien ohne Rückfall auf die Vorschau", () => {
  const dir = mkdtempSync(join(tmpdir(), "portal-config-"));
  try {
    expect(() => loadRegistry(dir)).toThrow();
    writeFileSync(join(dir, "demo.json"), JSON.stringify(demo));
    expect(loadRegistry(dir)("localhost")).toBeUndefined();
    expect(loadRegistry(dir)("demo.example")?.view.name).toBe(demo.name.de);
    writeFileSync(join(dir, "second.json"), "{");
    expect(() => loadRegistry(dir)).toThrow();
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("Stellenkoordinaten gelten nur im zugeordneten Portal", () => {
  const resolve = createRegistry([preview, demo]);
  const tenant = resolve("demo.example");
  expect(tenant?.officeCoordinate("7001")).toEqual({ lat: 52.51, lon: 12.35 });
  expect(tenant?.officeCoordinate("7002")).toBeUndefined();
  expect(resolve("localhost")?.officeCoordinate("7001")).toBeUndefined();
  expect(tenant?.view).not.toHaveProperty("officeCoordinates");
});

test("Footerziele sind portalgebunden und akzeptieren nur HTTPS", () => {
  const resolve = createRegistry([preview, demo]);
  expect(resolve("localhost")?.view.footerLinks.homepage).toBe("https://www.havelland.de/");
  expect(resolve("demo.example")?.view.footerLinks).toEqual({});
  expect(() =>
    createRegistry([{ ...demo, footerLinks: { homepage: "javascript:alert(1)" } }]),
  ).toThrow();
});

test("Cache-Einstellungen bleiben im Server und werden pro Portal ergänzt", () => {
  const resolve = createRegistry([
    preview,
    { ...demo, busCache: { enabled: true, formsSeconds: 0 } },
  ]);
  const portal = resolve("demo.example");
  expect(portal?.busCache).toMatchObject({
    enabled: true,
    formsSeconds: 0,
    areasSeconds: 86400,
    catalogSeconds: 21600,
    officesSeconds: 3600,
  });
  expect(portal?.view).not.toHaveProperty("busCache");
  expect(resolve("localhost")?.busCache.enabled).toBe(false);
});

test("Gebietslisten müssen genau einem Portal und einer Quelle zugeordnet sein", () => {
  const areas = { "902": "West" };
  expect(() => createRegistry([{ ...demo, areas }], { demo: areas })).toThrow(
    "Doppelte Gebietsliste",
  );
  expect(() => createRegistry([demo], { fremd: areas })).toThrow("Unbekannte Portal-ID");
  expect(() => createRegistry([demo], { demo: [] })).toThrow("Ungültige Gebietsliste");
  expect(() => createRegistry([demo], { demo: { "902": " " } })).toThrow("Ungültiges Gebiet");
  expect(() => loadRegistry(" ")).toThrow("Konfigurationspfad fehlt");
});
