import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";
import demo from "../../contracts/v1/examples/local.json" with { type: "json" };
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
