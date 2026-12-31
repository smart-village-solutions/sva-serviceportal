import { afterAll, beforeAll, expect, test } from "vitest";
import { startBus, testKey } from "../../../tests/bus-http.ts";
import { createBus } from "./client.server.ts";

let server: Awaited<ReturnType<typeof startBus>>;
beforeAll(async () => {
  server = await startBus();
});
afterAll(() => server?.close());
function client(timeoutMs = 3000, key = testKey) {
  return createBus({ mode: "live", key, timeoutMs }, (url, init) =>
    fetch(server.origin + url.pathname + url.search, init),
  );
}
test("HTTP für Katalog, Themen, Standorte, Leistungen und kontrolliertes Ziel", async () => {
  const bus = client();
  expect((await bus.officeDirectory("10577")).total).toBe(21);
  expect((await bus.officeDetail("7001")).name).toBe("Beispielstelle 01");
  expect((await bus.categories("10577")).items.map((x) => x.id)).toContain("109394461");
  expect((await bus.areas("Rathenow")).total).toBe(1);
  expect((await bus.catalog("10577")).total).toBe(8);
  expect((await bus.search("Wohn", "10577")).total).toBe(2);
  expect((await bus.search("unbekannt", "10577")).total).toBe(0);
  expect((await bus.search("test-delay", "10577")).total).toBe(1);
  expect((await bus.offices("101688305", "10577")).items[0]?.name).toContain("50.1");
  expect((await bus.forms("101688305", "10577")).total).toBe(0);
  const url = (await bus.service("101688305", "10577")).onlineServices?.[0]?.url;
  expect(url).toBe(`${server.origin}/test-target`);
  expect(await (await fetch(`${server.origin}/test-target`)).text()).toBe("Testziel");
});
test("HTTP-Fehler, Wartezeit und Zugang", async () => {
  await expect(client().search("test-limit", "10577")).rejects.toMatchObject({
    kind: "rate-limit",
    retryAfterSeconds: 3,
  });
  await expect(client().search("test-error", "10577")).rejects.toMatchObject({ kind: "upstream" });
  await expect(client().search("test-format", "10577")).rejects.toMatchObject({
    kind: "invalid-response",
  });
  await expect(client(50).search("test-delay", "10577")).rejects.toMatchObject({ kind: "timeout" });
  await expect(client(3000, "invalid").catalog("10577")).rejects.toMatchObject({ kind: "access" });
});
