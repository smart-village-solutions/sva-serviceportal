import { createBus } from "@sva/bus/server";
import { BusError } from "@sva/bus/transport.server";
import { cacheDefaults } from "@sva/portal-config/server";
import { afterEach, expect, test, vi } from "vitest";
import { concurrentReads } from "./concurrent-reads.server";
import { Metrics } from "./monitoring.server";
import { ReadCache } from "./read-cache.server";

const policy = {
  ...cacheDefaults,
  enabled: true,
  maxMiB: 1,
  servicesSeconds: 2,
  revalidateSeconds: 1,
  ifErrorSeconds: 15,
};
afterEach(() => {
  vi.useRealTimers();
});
test("Getrennte Ergebnisse je Portalversion, Sprache, Gebiet und Seite ohne Suchcache", async () => {
  const source = createBus({ mode: "fixture" });
  const read = vi.spyOn(source, "service").mockResolvedValue({ id: "1", name: "Original" });
  const list = vi.spyOn(source, "catalog").mockResolvedValue({ total: 0, items: [] });
  const scope = {};
  const first = concurrentReads(source, scope, policy);
  const second = concurrentReads(source, scope, policy);
  (await first.service("1", "1", "de")).name = "Kopie";
  expect((await second.service("1", "1", "de")).name).toBe("Original");
  await second.service("1", "1", "en");
  await second.service("1", "2", "de");
  await concurrentReads(source, {}, policy).service("1", "1", "de");
  expect(read).toHaveBeenCalledTimes(4);
  await first.catalog("1", 0);
  await second.catalog("1", 20);
  await second.catalog("1", 0);
  expect(list).toHaveBeenCalledTimes(2);
  expect(first.search).toBe(source.search);
});
test("Während einer Aktualisierung sofort alte Daten, danach neuer Stand", async () => {
  vi.useFakeTimers();
  const m = new Metrics();
  const store = new ReadCache(policy, (event) => m.cache("demo", event));
  let finish = (_value: string) => {};
  const delayed = new Promise<string>((resolve) => {
    finish = resolve;
  });
  const load = vi.fn().mockResolvedValueOnce("alt").mockReturnValueOnce(delayed);
  const get = () => store.read("privat", 2, load);
  await get();
  vi.advanceTimersByTime(2000);
  expect(await Promise.all([get(), get()])).toEqual(["alt", "alt"]);
  expect(load).toHaveBeenCalledTimes(2);
  finish("neu");
  await vi.advanceTimersByTimeAsync(1);
  expect(await get()).toBe("neu");
  expect(m.render()).toContain('portal_bus_cache_total{portal="demo",event="avoided"} 2');
  expect(m.render()).not.toContain("privat");
});
test("Drosselung respektiert Retry-After und verlängert nie die harte Grenze", async () => {
  vi.useFakeTimers();
  const record = vi.fn();
  const store = new ReadCache(policy, record);
  const load = vi.fn().mockResolvedValueOnce(1).mockRejectedValue(new BusError("rate-limit", 60));
  const get = () => store.read("x", 2, load);
  await get();
  vi.advanceTimersByTime(3000);
  expect(await get()).toBe(1);
  expect(await get()).toBe(1);
  expect(load).toHaveBeenCalledTimes(2);
  expect(record).toHaveBeenCalledWith("refresh_error");
  vi.advanceTimersByTime(14000);
  await expect(get()).rejects.toThrow("rate-limit");
});
test.each(["access", "not-found", "invalid-response", "http"] as const)(
  "Kein Rückfall bei %s",
  async (kind) => {
    vi.useFakeTimers();
    const store = new ReadCache(policy, vi.fn());
    const load = vi
      .fn()
      .mockResolvedValueOnce(1)
      .mockRejectedValueOnce(new BusError(kind))
      .mockResolvedValueOnce(2);
    const get = () => store.read("x", 2, load);
    await get();
    vi.advanceTimersByTime(3000);
    await expect(get()).rejects.toThrow(kind);
    expect(await get()).toBe(2);
  },
);
test("Speichergrenze verdrängt den ältesten Eintrag, übergroße Antworten und TTL 0 bleiben draußen", async () => {
  const record = vi.fn();
  const store = new ReadCache(policy, record);
  const load = vi.fn(async () => "a".repeat(600000));
  for (const key of ["a", "b", "a"]) await store.read(key, 5, load);
  expect(load).toHaveBeenCalledTimes(3);
  expect(record).toHaveBeenCalledWith("eviction");
  await store.read("big", 5, async () => "a".repeat(1100000));
  expect(record).toHaveBeenCalledWith("oversize");
  for (let i = 0; i < 2; i++) await store.read("none", 0, load);
  expect(load).toHaveBeenCalledTimes(5);
});
test("Hintergrundfehler bei gelöschter Leistung entfernt den Stand sofort", async () => {
  vi.useFakeTimers();
  const store = new ReadCache(policy, vi.fn());
  const load = vi.fn().mockResolvedValueOnce("alt").mockRejectedValue(new BusError("not-found"));
  const get = () => store.read("x", 2, load);
  await get();
  vi.advanceTimersByTime(2000);
  expect(await get()).toBe("alt");
  await vi.advanceTimersByTimeAsync(1);
  await expect(get()).rejects.toThrow("not-found");
});
