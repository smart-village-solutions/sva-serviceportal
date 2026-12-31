import { once } from "node:events";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test, vi } from "vitest";
import { createServers, loadLoginFile } from "./runtime.mjs";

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
  mkdirSync(join(client, "images"));
  writeFileSync(join(client, "images", "location.svg"), "<svg/>");
  writeFileSync(join(client, "logo.png"), "logo");
  writeFileSync(join(client, "assets", "theme.css"), "body{}");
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
  const icon = await fetch(`${base}/favicon.ico`);
  expect(icon.headers.get("content-type")).toBe("image/svg+xml");
  expect(await icon.text()).toBe("<svg/>");
  expect(app.fetch).not.toHaveBeenCalled();
  expect(asset.headers.get("content-encoding")).toBe("gzip");
  expect(asset.headers.get("vary")).toContain("Accept-Encoding");
  const plain = await fetch(`${base}/assets/theme.css`, {
    headers: { "accept-encoding": "gzip;q=0, identity" },
  });
  expect(plain.headers.has("content-encoding")).toBe(false);
  expect(await plain.text()).toBe("body{}");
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
  await fetch(`${base}/auth/session`, {
    headers: { cookie: "unrelated=secret; __Host-portal=test_session" },
  });
  expect(app.fetch.mock.lastCall[0].headers.get("cookie")).toBe("__Host-portal=test_session");
  const html = () =>
    new Response("Startseite", {
      headers: {
        "content-type": "text/html; charset=utf-8",
        "content-length": "10",
        vary: "Origin",
      },
    });
  app.fetch.mockResolvedValueOnce(html()).mockResolvedValueOnce(html());
  const home = await fetch(base);
  expect(home.headers.get("content-encoding")).toBe("gzip");
  expect(home.headers.get("vary")).toBe("Origin, Accept-Encoding");
  expect(home.headers.has("content-length")).toBe(false);
  expect(await home.text()).toBe("Startseite");
  expect((await fetch(`${base}/auth/session`)).headers.has("content-encoding")).toBe(false);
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

test("Die optionale Login-Datei übernimmt nur erlaubte Felder", ({ onTestFinished }) => {
  const dir = mkdtempSync(join(tmpdir(), "portal-oidc-"));
  onTestFinished(() => {
    vi.unstubAllEnvs();
    rmSync(dir, { recursive: true, force: true });
  });
  for (const field of [
    "PORTAL",
    "ISSUER",
    "CLIENT_ID",
    "CLIENT_SECRET",
    "REDIRECT_URI",
    "LABEL",
    "REGISTRATION",
  ])
    vi.stubEnv(`PORTAL_OIDC_${field}`, undefined);
  vi.stubEnv("BUS_DATA_MODE", "fixture");
  loadLoginFile(dir);
  expect(process.env.PORTAL_OIDC_PORTAL).toBeUndefined();
  writeFileSync(
    join(dir, "portal-login.env"),
    'PORTAL_OIDC_PORTAL=sample\nPORTAL_OIDC_LABEL="Test Login"\nBUS_DATA_MODE=live',
  );
  loadLoginFile(dir);
  expect(process.env.PORTAL_OIDC_PORTAL).toBe("sample");
  expect(process.env.PORTAL_OIDC_LABEL).toBe("Test Login");
  expect(process.env.BUS_DATA_MODE).toBe("fixture");
});
