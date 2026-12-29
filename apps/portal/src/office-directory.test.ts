import { expect, test, vi } from "vitest";
import { readOfficeDirectory } from "./office-directory.server";

const duplicate = { name: "Ämterhaus", placename: "Musterstadt" };
const sample = () => ({
  officeDetail: vi.fn(async (id: string) => ({ id, name: "Musterbüro" })),
  officeDirectory: vi.fn(async (_area: string, start = 0) => ({
    total: 4,
    items:
      start === 0
        ? [
            { id: "1", ...duplicate },
            { id: "2", name: "Bauamt" },
          ]
        : [
            { id: "2", name: "Bauamt" },
            { id: "3", ...duplicate },
          ],
  })),
});
test("Standortverzeichnis vereint BUS-Seiten nach ID und unterscheidet gleichnamige Einträge", async () => {
  const bus = sample();
  const result = await readOfficeDirectory(bus, "55", 80, undefined, "A");
  expect(result.officeOffset).toBe(0);
  expect(result.officeTotal).toBe(2);
  expect(result.officeItems.map(({ id, duplicate }) => [id, duplicate])).toEqual([
    ["1", true],
    ["3", true],
  ]);
  expect(result.officeLetters).toEqual(["A", "B"]);
  expect(bus.officeDirectory).toHaveBeenLastCalledWith("55", 2, 500);
  expect(bus.officeDetail).not.toHaveBeenCalled();
});
test("Gebietsfremde Direktlinks lösen keine Detailabfrage aus", async () => {
  const bus = sample();
  const result = await readOfficeDirectory(bus, "55", 0, "99");
  expect(result.officeMissing).toBe(true);
  expect(result.officeDetail).toBeNull();
  expect(bus.officeDetail).not.toHaveBeenCalled();
});
test("Verzeichnisfehler erscheinen niemals als leeres Ergebnis", async () => {
  const bus = sample();
  bus.officeDirectory.mockRejectedValueOnce(new Error("unavailable"));
  await expect(readOfficeDirectory(bus, "55", 0)).rejects.toThrow("unavailable");
});
