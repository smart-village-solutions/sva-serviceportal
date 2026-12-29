import { expect, test } from "vitest";
import { collectPages, directoryPage } from "./pages.ts";

test("Überlappung vor Sortierung, Umlauten und Blättern bereinigen", async () => {
  const rows = Array.from({ length: 22 }, (_, i) => ({
    id: String(i),
    name: i === 0 ? "Ämter" : `Antrag ${String(i)}`,
  }));
  const load = async (offset: number) => ({
    total: 23,
    items: offset ? rows.slice(19) : rows.slice(0, 20),
  });
  const a = await directoryPage(load, "A"),
    b = await directoryPage(load, "A", 20);
  expect(a.total).toBe(22);
  expect(new Set([...a.items, ...b.items].map((x) => x.id)).size).toBe(22);
  await expect(directoryPage(async () => ({ total: 4, items: [] }))).rejects.toThrow();
});

test("Kurze Seiten versetzen den Offset um die gelieferte Zahl einschließlich Dubletten", async () => {
  const calls: number[] = [];
  const ids = ["1", "2", "2", "3", "4"];
  const page = await directoryPage(
    async (offset) => {
      calls.push(offset);
      return {
        total: ids.length,
        items: ids.slice(offset, offset + 2).map((id) => ({ id, name: "Öffnung" })),
      };
    },
    "O",
    300,
  );
  expect(calls).toEqual([0, 2, 4]);
  expect(page.items.map(({ id }) => id)).toEqual(["1", "2", "3", "4"]);
  expect(page.offset).toBe(0);
});

test("Eine während des Abrufs geschrumpfte Liste gilt nicht als vollständig", async () => {
  await expect(
    directoryPage(async (offset) =>
      offset ? { total: 1, items: [] } : { total: 3, items: [{ id: "1", name: "Test" }] },
    ),
  ).rejects.toThrow("Unvollständige BUS-Liste");
});

test("Klammern, Ziffern und Anführungszeichen ändern nur den Filterbuchstaben", async () => {
  const items = ["(Wieder-)Anmeldung", "(Neu-)Zulassung", "  „Änderung“", "115 Bürgertelefon"].map(
    (name, index) => ({ id: String(index), name }),
  );
  const load = async () => ({ items, total: items.length });
  for (const [i, letter] of ["W", "N", "A", "B"].entries()) {
    const result = await directoryPage(load, letter);
    expect(result.items).toEqual([items[i]]);
    expect(result.letters).toContain(letter);
  }
});

test("Volle letzte Seite mit überlappender ID verdeckt keinen letzten Eintrag", async () => {
  const entries = ["1", "2", "3", "4"].map((id) => ({ id, name: "Stelle" }));
  const load = async (offset: number) => {
    const start = Math.max(0, offset - 1);
    return { total: 4, items: entries.slice(start, start + 2) };
  };
  expect(await collectPages(load, 2)).toEqual(entries);
});
