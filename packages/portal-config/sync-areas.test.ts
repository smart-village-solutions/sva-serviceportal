import { resolve } from "node:path";
import { expect, test } from "vitest";
import { syncAreas, syncOptions } from "../../scripts/sync-areas.ts";

const item = (id: string, name: string, kind: string, refId: string) => ({
  id,
  name,
  areaType: { name: kind },
  parent: { refId },
});
const rows = [
  item("1", "Musterkreis", "Landkreis", "99"),
  item("2", "Nord", "Amt", "1"),
  item("3", "Nord", "Gemeinde", "2"),
  item("4", "Süd-West", "Stadt", "1"),
  item("5", "Dorf", "Ortsteil", "3"),
  item("6", "Dorf", "Ortsteil", "4"),
  item("7", "Fremd", "Ortsteil", "88"),
];
const labels = {
  "1": "Gesamtes Musterkreis",
  "2": "Amt Nord",
  "3": "Gemeinde Nord",
  "4": "Süd-West",
};
const fake =
  (items: typeof rows) =>
  async (_term: string, offset = 0) => ({
    items: items.slice(offset, offset + 2),
    total: items.length,
  });

test("Suchseiten nach ID zusammenführen und gleichnamige Ortsteile über die Gemeinde unterscheiden", async () => {
  const names = new Set<string>();
  const result = await syncAreas(
    async (term, offset) => {
      names.add(term);
      return fake(rows)(term, offset);
    },
    "1",
    ["3", "4"],
    labels,
  );
  expect([...names]).toEqual(["Musterkreis", "Nord", "Süd"]);
  expect(result).toEqual({
    areas: { ...labels, "5": "Dorf (Nord)", "6": "Dorf (Süd-West)" },
    parents: { "3": "2", "5": "3", "6": "4" },
  });
});
test("Keine unbemerkte Löschung bei fehlenden Treffern", async () => {
  await expect(
    syncAreas(fake(rows), "1", ["3", "4"], { ...labels, "9": "Alt (Nord)" }),
  ).rejects.toThrow("Fehlende Gebiete");
});
test("Eine fremde Gemeinde und ein unbekannter Kartenbezug blockieren den Import", async () => {
  await expect(
    syncAreas(fake(rows.filter((r) => r.id !== "2")), "1", ["3", "4"], labels),
  ).rejects.toThrow("Kreiszuordnung");
  await expect(syncAreas(fake(rows), "1", ["4"], labels)).rejects.toThrow("Kartenzuordnung prüfen");
});
test("Unvollständige und überlappende Seiten abbrechen", async () => {
  await expect(
    syncAreas(async () => ({ total: 1, items: [] }), "1", ["3", "4"], labels),
  ).rejects.toThrow("Unvollständige");
  await expect(syncAreas(fake([...rows, ...rows]), "1", ["3", "4"], labels)).rejects.toThrow(
    "Überlappende",
  );
});
test("Widersprüche zwischen Suchbegriffen und fehlerhafte Elternbezüge erkennen", async () => {
  await expect(
    syncAreas(
      async (term) => ({ total: 1, items: [item("1", term, "Landkreis", "99")] }),
      "1",
      ["3", "4"],
      labels,
    ),
  ).rejects.toThrow("Widersprüchliche");
  await expect(
    syncAreas(fake([...rows, item("9", "Alt", "Ortsteil", "")]), "1", ["3", "4"], labels),
  ).rejects.toThrow("Eltern-ID");
});

test("Abweichende Gemeindeschlüssel verhindern das Schreiben", async () => {
  await expect(syncAreas(fake(rows), "1", ["3", "4"], labels, { "12000001": "3" })).rejects.toThrow(
    "Gemeindeschlüssel",
  );
});

test("Falscher Gebietstyp und ungültiges Kreisgebiet verhindern die Übernahme", async () => {
  await expect(syncAreas(fake(rows), "2", ["3", "4"], labels)).rejects.toThrow("Landkreis fehlt");
  await expect(syncAreas(fake(rows), "1", ["2", "4"], labels)).rejects.toThrow("Kartenbezug fehlt");
});

test("Gebietsabgleich schreibt nur mit ausdrücklicher Option und eindeutigem Paketpfad", () => {
  expect(syncOptions([])).toEqual({ dir: undefined, write: false });
  expect(syncOptions(["--package", "demo"])).toEqual({ dir: resolve("demo"), write: false });
  expect(syncOptions(["--package", "demo", "--write"])).toEqual({
    dir: resolve("demo"),
    write: true,
  });
  expect(syncOptions(["--write"]).write).toBe(true);
  for (const args of [["--package"], ["--package", "--write"], ["--write", "--write"], ["--other"]])
    expect(() => syncOptions(args)).toThrow();
});

test.each([[], ["3", "3"], ["1", "3"]])(
  "Ungültige Kartenliste vor der Suche abweisen (Fall %#)",
  async (...ids: string[]) => {
    await expect(syncAreas(fake(rows), "1", ids, labels)).rejects.toThrow(
      "Fehlerhafte Kartenzuordnung",
    );
  },
);
test("Fehlende Bezeichnungen und unerwartete Ebenen blockieren den Abgleich", async () => {
  await expect(syncAreas(fake(rows), "1", ["3", "8"], labels)).rejects.toThrow("Gebietsname fehlt");
  const extra = item("8", "Fremd", "Stadt", "3");
  await expect(syncAreas(fake([...rows, extra]), "1", ["3", "4"], labels)).rejects.toThrow(
    "Unbekannte Gebietsebene 8",
  );
});
