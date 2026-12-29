import { once } from "node:events";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test, vi } from "vitest";
import { createServers } from "./runtime.mjs";

async function listen(server) {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return `http://127.0.0.1:${server.address().port}`;
}
test("Statische Inhalte kommen nur aus dem Build-Index, Betriebsdaten nur vom Kontrollport", async ({
  onTestFinished,
}) => {
  const client = mkdtempSync(join(tmpdir(), "portal-client-"));
  mkdirSync(join(client, "assets"));
  writeFileSync(join(client, "assets", "app.js"), "bundle");
  writeFileSync(join(client, "logo.png"), "logo");
  const registry = Object.assign(() => ({ keyName: "PORTAL_BUS_KEY_TEST" }), {
    portals: [{ domains: ["localhost"] }],
  });
  vi.stubGlobal(Symbol.for("portal.registry"), () => registry);
  vi.stubGlobal(Symbol.for("portal.metrics"), () => "sample 1");
  vi.stubEnv("PORTAL_BUS_KEY_TEST", "fixture");
  const app = { fetch: vi.fn(async (request) => new Response(request.method, { status: 404 })) };
  const { main, admin } = createServers(client, app);
  onTestFinished(() => {
    main.close();
    admin.close();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    rmSync(client, { recursive: true, force: true });
  });
  const base = await listen(main);
  const control = await listen(admin);
  const asset = await fetch(`${base}/assets/app.js?v=3`);
  expect(await asset.text()).toBe("bundle");
  expect(asset.headers.get("cache-control")).toContain("immutable");
  expect((await fetch(`${base}/logo.png`)).headers.get("content-type")).toBe("image/png");
  expect(app.fetch).not.toHaveBeenCalled();
  writeFileSync(join(client, "later.txt"), "not indexed");
  const absent = await fetch(`${base}/later.txt`, {
    headers: { cookie: "sample=1", "x-example": "yes" },
  });
  expect(absent.status).toBe(404);
  expect(await absent.text()).toBe("GET");
  const headers = app.fetch.mock.calls[0][0].headers;
  expect(headers.has("cookie")).toBe(false);
  expect(headers.get("x-example")).toBe("yes");
  expect((await fetch(base, { method: "PUT" })).status).toBe(405);
  expect(await (await fetch(base, { method: "HEAD" })).text()).toBe("");
  expect(await (await fetch(base, { method: "POST", body: "test" })).text()).toBe("POST");
  app.fetch.mockRejectedValueOnce(new Error("offline"));
  expect((await fetch(base)).status).toBe(500);
  vi.stubGlobal(Symbol.for("portal.registry"), () => () => undefined);
  expect((await fetch(base)).status).toBe(421);
  vi.stubGlobal(Symbol.for("portal.registry"), () => undefined);
  expect((await fetch(base)).status).toBe(503);
  expect((await fetch(`${control}/readyz`)).status).toBe(503);
  vi.stubGlobal(Symbol.for("portal.registry"), () => registry);
  for (const path of ["/healthz", "/readyz", "/metrics"]) {
    expect((await fetch(base + path)).status).toBe(404);
    expect((await fetch(control + path)).status).toBe(200);
  }
  expect((await fetch(`${control}/unknown`)).status).toBe(404);
  expect((await fetch(control, { method: "POST" })).status).toBe(405);
});
