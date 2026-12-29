import { createBus } from "@sva/bus/server";
import { expect, test } from "vitest";
import { readTopics, topicPreview } from "./topics.server";

test("Ortsfilter, BUS-Reihenfolge und getrennte Themenwurzeln", async () => {
  const bus = createBus({ mode: "fixture" });
  const town = await readTopics(bus, "10577", "109394461");
  expect(town[0]?.children.map((c) => c.name)).toEqual(["Beratung", "Bauen und Wohnen"]);
  const district = await readTopics(bus, "10547", "109394461");
  expect(district[0]?.children.map((c) => c.name)).toEqual(["Bauen und Wohnen"]);
  expect(await readTopics(bus, "10547", "109394461", "90001")).toEqual([]);
  expect(await readTopics(bus, "10577", "109397139", "109394482")).toEqual([]);
  const housing = await readTopics(bus, "10577", "109394461", "109394482");
  expect(housing[0]?.ancestors.map((c) => c.id)).toEqual(["109394461", "109394480"]);
  expect(housing[0]?.items.map((row) => row.id)).toEqual(["101688305"]);
});

test("Direkte Leistungen bleiben auf Zwischenebenen erhalten und werden nach ID geblättert", async () => {
  const items = Array.from({ length: 21 }, (_, i) => ({
    id: String(i),
    name: `Test ${String(i).padStart(2, "0")}`,
  }));
  const categories = [
    { id: "109394461", name: "Privat", publicServiceTypes: [] },
    { id: "10", parentId: "109394461", name: "Thema", publicServiceTypes: [...items, ...items] },
    { id: "11", parentId: "10", name: "Unterthema", publicServiceTypes: items },
  ];
  const bus = {
    categories: async () => ({ total: categories.length, items: categories }),
    catalog: async () => ({ items, total: items.length }),
  };
  const [topic] = await readTopics(bus, "10577", "109394461", "10", 20);
  expect(topic?.children).toMatchObject([{ id: "11", name: "Unterthema", count: 21 }]);
  const preview = await topicPreview(bus, "10577", { privat: "109394461", unternehmen: "9999" });
  expect(preview.privat).toEqual([
    { id: "10", name: "Thema", count: 21, examples: ["Unterthema"] },
  ]);
  expect(preview.unternehmen).toEqual([]);
  expect(topic?.total).toBe(21);
  expect(topic?.items.map((c) => c.id)).toEqual(["20"]);
});
test("Katalogausfall bleibt von einer leeren Themenmenge unterscheidbar", async () => {
  const bus = createBus({ mode: "fixture" });
  await expect(
    readTopics(
      {
        ...bus,
        catalog: async () => {
          throw Error("offline");
        },
      },
      "10577",
      "109394461",
    ),
  ).rejects.toThrow("offline");
});

const sampleTree = (cyclic = false) => {
  const items = [{ id: "12", name: "Wohngeld" }];
  const categories = [
    { id: "1", name: "Oberthema", publicServiceTypes: [] },
    { id: "2", name: "Wohnen", parentId: "1", publicServiceTypes: [] },
    { id: "3", name: "Zuschuss", parentId: "2", publicServiceTypes: items },
    { id: "4", name: "Anderes Thema", parentId: cyclic ? "4" : "1", publicServiceTypes: items },
  ];
  return {
    categories: async () => ({ total: categories.length, items: categories }),
    catalog: async () => ({ total: items.length, items }),
  };
};
test("Eine konfigurierte Themenwurzel unter einem Oberthema begrenzt den Pfad", async () => {
  const bus = sampleTree();
  const [branch] = await readTopics(bus, "10577", "2");
  expect(branch?.children.map(({ id }) => id)).toEqual(["3"]);
  const [leaf] = await readTopics(bus, "10577", "2", "3");
  expect(leaf?.ancestors.map(({ id }) => id)).toEqual(["2"]);
  expect(await readTopics(bus, "10577", "2", "4")).toEqual([]);
});
test("Ein Zyklus in einem fremden Zweig blockiert die gültigen Themen nicht", async () => {
  const bus = sampleTree(true);
  const [leaf] = await readTopics(bus, "10577", "1", "3");
  expect(leaf?.items.map(({ id }) => id)).toEqual(["12"]);
});
test("Eine zyklische Themenwurzel meldet einen Fehler statt einer leeren Liste", async () => {
  await expect(readTopics(sampleTree(true), "10577", "4")).rejects.toThrow(
    "Zyklische BUS-Themenzuordnung",
  );
});
