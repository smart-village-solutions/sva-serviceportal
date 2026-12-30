import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";
import demo from "../../contracts/v1/examples/local.json" with { type: "json" };
import { comparePublishedAreas } from "../../scripts/sync-areas.ts";
import { activate, check, createRuntime, status } from "./state.ts";

function setup() {
  const dir = mkdtempSync(join(tmpdir(), "portal-state-"));
  const state = join(dir, "state"),
    source = join(dir, "input");
  const portal = join(source, "demo");
  mkdirSync(portal, { recursive: true });
  const save = (value: unknown) =>
    writeFileSync(join(portal, "portal.json"), JSON.stringify(value));
  save(demo);
  return {
    state,
    source,
    save,
    portal,
    close: () => rmSync(dir, { recursive: true, force: true }),
  };
}

test("Aktivierung ist pro Anfrage konsistent und übersteht Neustart und Rücknahme", async () => {
  const { state, source, save, close } = setup();
  try {
    const r = createRuntime(state, undefined);
    const version = () => r.resolve("demo.example")?.view.version;
    expect(version()).toBeUndefined();
    activate(state, source);
    expect(version()).toBe(2);
    save({ ...demo, version: 3 });
    await r.run(
      async () => {
        activate(state, source);
        await Promise.resolve();
        expect(version()).toBe(2);
      },
      () => {
        throw Error();
      },
    );
    expect(version()).toBe(3);
    save({ ...demo, version: 4, domains: [] });
    expect(() => activate(state, source)).toThrow();
    expect(createRuntime(state, undefined).resolve("demo.example")?.view.version).toBe(3);
    activate(state);
    expect(status(state)[0]?.version).toBe(4);
    save(demo);
    expect(() => activate(state, source)).toThrow();
    expect(version()).toBe(4);
  } finally {
    close();
  }
});

test("Paketgrenzen, ungültige Medien, unbekannte Optionen, Kontraste und Gebietszyklen", () => {
  const { source, portal, save, close } = setup();
  try {
    for (const change of [
      { portalId: "other" },
      { secret: "no" },
      { presentation: { hero: "../bild.png" } },
      { presentation: { hero: "fehlt.png" } },
      { branding: { ...demo.branding, primary: "#eeeeee" } },
      { areas: { "902": "Ort" }, parents: { "902": "902" } },
      { analytics: { enabled: true } },
      { analytics: { enabled: true, siteId: 2, endpoint: "http://example.org/matomo.php" } },
    ]) {
      save({ ...demo, ...change });
      expect(() => check(source)).toThrow();
    }
    mkdirSync(join(portal, "assets"));
    writeFileSync(join(portal, "assets", "bild.png"), "kein Bild");
    save({ ...demo, presentation: { hero: "bild.png" } });
    expect(() => check(source)).toThrow(/PNG/);
    writeFileSync(join(portal, "presentation.json"), "{}");
    expect(() => check(source)).toThrow(/doppelte/);
  } finally {
    close();
  }
});

test("Unveränderte Aktivierung überschreibt den Rücknahmestand nicht", () => {
  const { state, source, save, close } = setup();
  try {
    activate(state, source);
    expect(() => activate(state)).toThrow("Kein vorheriger Stand");
    save({ ...demo, version: 3, name: { ...demo.name, de: "Neue Stadt" } });
    activate(state, source);
    activate(state, source);
    activate(state);
    const restored = createRuntime(state, undefined).resolve("demo.example");
    expect(restored?.view.name).toBe(demo.name.de);
    expect(restored?.view.version).toBe(4);
  } finally {
    close();
  }
});

test("Paketprüfung weist fehlende, beschädigte und falsch zugeordnete Dateien zurück", () => {
  const { source, portal, save, close } = setup();
  try {
    const path = join(portal, "portal.json");
    save({ ...demo, portalId: "fremd" });
    expect(() => check(source)).toThrow("Ordner und Portal-ID");
    writeFileSync(path, "{");
    expect(() => check(source)).toThrow("JSON-Syntax prüfen in portal.json");
    rmSync(path);
    expect(() => check(source)).toThrow("portal.json fehlt");
    mkdirSync(path);
    expect(() => check(source)).toThrow("Unzulässige Datei");
  } finally {
    close();
  }
});
test("Medienverzeichnis darf nur reguläre PNG-Dateien enthalten", () => {
  const { source, portal, close } = setup();
  try {
    const assets = join(portal, "assets");
    writeFileSync(assets, "kein Verzeichnis");
    expect(() => check(source)).toThrow("Verzeichnis erwartet");
    rmSync(assets);
    mkdirSync(assets);
    mkdirSync(join(assets, "foto.png"));
    expect(() => check(source)).toThrow("Unzulässiges Medium");
  } finally {
    close();
  }
});

test("Gebietsmonitor lehnt einen Stand ohne Pilotportal vor der BUS-Abfrage ab", async () => {
  const { source, state, close } = setup();
  try {
    activate(state, source);
    const lookup = async () => {
      throw new Error("Unerwartete BUS-Abfrage");
    };
    await expect(comparePublishedAreas(lookup, state)).rejects.toThrow("Pilotpaket fehlt");
  } finally {
    close();
  }
});
test("Nicht zugeordnete Medien und unbekannte Zusatzdateien blockieren das Paket", () => {
  const { source, portal, close } = setup();
  try {
    const assets = join(portal, "assets");
    mkdirSync(assets);
    writeFileSync(join(assets, "bild.png"), "unbenutzt");
    expect(() => check(source)).toThrow("Nicht zugeordnetes Medium");
    writeFileSync(join(portal, "fremd.json"), "{}");
    expect(() => check(source)).toThrow("Unbekannte oder doppelte Datei");
  } finally {
    close();
  }
});
