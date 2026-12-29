import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createBus } from "@sva/bus/server";
import { expect, test, vi } from "vitest";
import { Metrics } from "./monitoring.server";
import { actions, count } from "./usage";

function post(action: string, site = "same-origin", body?: string) {
  return new Request("https://a.example/_usage", {
    method: "POST",
    headers: { "X-Portal-Action": action, "Sec-Fetch-Site": site },
    body,
  });
}
test("Nutzungszähler trennen Portale und akzeptieren nur feste Aktionen ohne Inhalt", () => {
  const m = new Metrics();
  for (const action of actions) expect(m.usage("first", post(action)).status).toBe(204);
  expect(m.usage("second", post("portal_open")).status).toBe(204);
  for (const invalid of [
    post("private_query"),
    post("search", "cross-site"),
    post("search", "same-origin", "private_query"),
  ])
    expect(m.usage("first", invalid).status).toBe(400);
  const output = m.render();
  expect(output).not.toContain("private_query");
  expect(output).not.toContain("a.example");
  expect(output).toContain('portal_usage_total{portal="second",action="search"} 0');
  expect(output).toContain('portal_usage_total{portal="first",action="search"} 1');
  expect(typeof Reflect.get(globalThis, Symbol.for("portal.metrics"))).toBe("function");
});
test("BUS-Fehler, Portalstatus und Laufzeiten bleiben unterscheidbar", async () => {
  const m = new Metrics();
  const bus = createBus(
    { mode: "live", key: "test-key" },
    async () => new Response(null, { status: 503 }),
    (seconds, error) => m.measure("first", "bus", seconds, error),
  );
  await m.request("first", async () => {
    await expect(bus.forms("112222", "334444")).rejects.toThrow();
    return new Response(null, { status: 200 });
  });
  await expect(
    m.request("second", async () => {
      throw Error("private message");
    }),
  ).rejects.toThrow();
  const output = m.render();
  expect(output).toContain('portal_request_errors_total{portal="first",component="bus"} 1');
  expect(output).toContain('portal_request_errors_total{portal="first",component="portal"} 0');
  expect(output).toContain('portal_request_errors_total{portal="second",component="portal"} 1');
  expect(output).toContain(
    'portal_request_duration_seconds_bucket{portal="first",component="bus",le="+Inf"} 1',
  );
  expect(output).not.toMatch(/112222|test-key|private message/);
});
test("Referenzstatus unterscheidet fehlende oder defekte Datei, technische Fehler und Änderungen", () => {
  const m = new Metrics();
  const dir = mkdtempSync(join(tmpdir(), "reference-test-"));
  try {
    const path = join(dir, "reference-status.json");
    const missing = 'portal_reference_timestamp_seconds{portal="havelland"} 0';
    expect(m.render(dir)).toContain(missing);
    writeFileSync(path, "{}");
    expect(m.render(dir)).toContain(missing);
    writeFileSync(path, JSON.stringify({ timestamp: 123, total: 4, changed: 1, failed: 2 }));
    const output = m.render(dir);
    expect(output).toContain('portal_reference_timestamp_seconds{portal="havelland"} 123');
    expect(output).toContain('portal_reference_changed{portal="havelland"} 1');
    expect(output).toContain('portal_reference_failed{portal="havelland"} 2');
  } finally {
    rmSync(dir, { recursive: true });
  }
});
test("Browserzähler beachten Do Not Track, bleiben lokal und tolerieren Ausfälle", () => {
  const transport = vi.fn().mockRejectedValue(new Error("offline"));
  try {
    vi.stubGlobal("fetch", transport);
    vi.stubGlobal("navigator", { doNotTrack: "1" });
    count("search");
    expect(transport).not.toHaveBeenCalled();
    vi.stubGlobal("navigator", { doNotTrack: "0" });
    count("search");
    expect(transport).toHaveBeenCalledWith("/_usage", {
      method: "POST",
      headers: { "X-Portal-Action": "search" },
      credentials: "omit",
      mode: "same-origin",
      cache: "no-store",
      referrerPolicy: "no-referrer",
      redirect: "error",
      keepalive: true,
    });
  } finally {
    vi.unstubAllGlobals();
  }
});

test("Fixture-Daten erzeugen keine BUS-Laufzeit", async () => {
  const observe = vi.fn();
  const bus = createBus({ mode: "fixture" }, fetch, observe);
  await bus.forms("101688305", "10688");
  expect(observe).not.toHaveBeenCalled();
});
