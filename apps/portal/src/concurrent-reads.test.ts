import { createBus } from "@sva/bus/server";
import { expect, test, vi } from "vitest";
import { concurrentReads } from "./concurrent-reads.server";

test("Nur laufende identische Abrufe derselben Portalversion teilen", async () => {
  const source = createBus({ mode: "fixture" });
  const load = vi
    .spyOn(source, "catalog")
    .mockImplementation(async () => ({ items: [{ id: "1", name: "Test" }], total: 1 }));
  const scope = {};
  const a = concurrentReads(source, scope);
  const b = concurrentReads(source, scope);
  const [first, second] = await Promise.all([
    a.catalog("1"),
    b.catalog("1"),
    b.catalog("2"),
    concurrentReads(source, {}).catalog("1"),
  ]);
  expect(load).toHaveBeenCalledTimes(3);
  first.items.pop();
  expect(second.items).toHaveLength(1);
  await b.catalog("1");
  expect(load).toHaveBeenCalledTimes(4);
});
test("Kein gespeicherter Erfolg oder Fehler und keine gemeinsame Freitextsuche", async () => {
  const source = createBus({ mode: "fixture" });
  const read = vi
    .spyOn(source, "service")
    .mockRejectedValueOnce(Error("429"))
    .mockResolvedValueOnce({ id: "1", name: "A" })
    .mockResolvedValueOnce({ id: "1", name: "B" });
  const bus = concurrentReads(source, {});
  expect(bus.search).toBe(source.search);
  expect(bus.areas).toBe(source.areas);
  await expect(bus.service("1", "2")).rejects.toThrow("429");
  expect((await bus.service("1", "2")).name).toBe("A");
  expect((await bus.service("1", "2")).name).toBe("B");
  expect(read).toHaveBeenCalledTimes(3);
});
