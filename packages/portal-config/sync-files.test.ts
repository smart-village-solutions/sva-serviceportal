import { mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, test, vi } from "vitest";
import { replaceFiles } from "../../scripts/sync-areas.ts";

vi.mock("node:fs", async (importOriginal) => {
  const fs = await importOriginal<typeof import("node:fs")>();
  return { ...fs, renameSync: vi.fn(fs.renameSync) };
});
afterEach(() => vi.mocked(renameSync).mockReset());

const next = { areas: { "1": "Kreis", "2": "Ort" }, parents: { "2": "1" } };
function setup() {
  const dir = mkdtempSync(join(tmpdir(), "portal-gebiete-"));
  const areas = join(dir, "areas.json");
  const parents = join(dir, "parents.json");
  writeFileSync(areas, '{"1":"Alt"}\n');
  writeFileSync(parents, "{}\n");
  return { dir, areas, parents, close: () => rmSync(dir, { recursive: true, force: true }) };
}

test("Gebietsabgleich ersetzt beide Dateien und räumt Zwischenstände auf", () => {
  const { dir, areas, parents, close } = setup();
  try {
    replaceFiles(next, dir);
    expect(JSON.parse(readFileSync(areas, "utf8"))).toEqual(next.areas);
    expect(JSON.parse(readFileSync(parents, "utf8"))).toEqual(next.parents);
    expect(readdirSync(dir).sort()).toEqual(["areas.json", "parents.json"]);
  } finally {
    close();
  }
});
test("Fehler beim zweiten Austausch stellt die ursprünglichen Bytes wieder her", async () => {
  const { dir, areas, parents, close } = setup();
  try {
    const fs = await vi.importActual<typeof import("node:fs")>("node:fs");
    vi.mocked(renameSync)
      .mockImplementationOnce(fs.renameSync)
      .mockImplementationOnce(() => {
        throw new Error("Zweiter Austausch fehlgeschlagen");
      });
    expect(() => replaceFiles(next, dir)).toThrow("Zweiter Austausch fehlgeschlagen");
    expect(readFileSync(areas, "utf8")).toBe('{"1":"Alt"}\n');
    expect(readFileSync(parents, "utf8")).toBe("{}\n");
    expect(readdirSync(dir).sort()).toEqual(["areas.json", "parents.json"]);
  } finally {
    close();
  }
});
