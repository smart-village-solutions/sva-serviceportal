import { loadRegistry } from "@sva/portal-config/server";
import { expect, test, vi } from "vitest";
import { discoveryFile, robots } from "./discovery.server";
import { parsePath, publicPath, rewrite } from "./public-path";
import { portalContext } from "./registry.server";

test("Ortsbezug, ID und Seitenzahl überstehen den Rundlauf", () => {
  const view = { areas: { "3": "Groß Döbern" }, defaultAreaId: "2" };
  const service = { area: "3", service: "123" };
  const path = publicPath(view, service, "Hilfe & Zuschüsse");
  expect(path).toBe("/de/orte/3-gross-dobern/leistungen/123-hilfe-zuschusse/");
  expect(parsePath(path)).toEqual(service);
  const catalog = { page: "az", letter: "Z", offset: "20", lang: "en" } as const;
  expect(parsePath(publicPath(view, catalog))).toEqual(catalog);
  expect(parsePath("/de/leistungen/seite/0/")).toBeUndefined();
  expect(rewrite.output({ url: new URL("https://a.example/?publicPath=//b.example/") })?.href).toBe(
    "https://a.example/",
  );
});
test("Suche und Trainingscrawler sind unabhängig und Vorschauen gesperrt", () => {
  const config = {
    origin: "https://portal.example",
    indexable: true,
    discovery: { chatgptSearch: true, gptBot: false },
  };
  expect(robots(config)).toContain("OAI-SearchBot\nAllow: /");
  expect(robots(config)).toContain("GPTBot\nDisallow: /");
  expect(robots({ ...config, discovery: { chatgptSearch: false, gptBot: true } })).toContain(
    "GPTBot\nAllow: /",
  );
  expect(robots({ ...config, indexable: false })).not.toMatch(/Sitemap|Allow:/);
});

test.each([
  "/de/behoerden/7001/",
  "/de/orte/3-gross-dobern/behoerden/b/seite/2/",
  "/en/privat/123/seite/2/",
  "/de/unternehmen/123/",
])("Verzeichnislink bleibt stabil %s", (path) => {
  const params = parsePath(path);
  expect(params).toBeDefined();
  expect(publicPath({ areas: { "3": "Groß Döbern" }, defaultAreaId: "2" }, params ?? {})).toBe(
    path,
  );
});

test("Sitemap verwirft Fehlversuche und teilt den Katalog nur innerhalb derselben Version", async ({
  onTestFinished,
}) => {
  vi.stubEnv("BUS_DATA_MODE", "fixture");
  onTestFinished(() => {
    vi.unstubAllEnvs();
  });
  const portal = loadRegistry(undefined)("localhost");
  if (!portal) throw Error("Vorschau fehlt");
  const ctx = portalContext(portal, "localhost");
  const connect = vi.fn(ctx.connect).mockImplementationOnce(() => {
    throw Error("offline");
  });
  const read = (version: number) =>
    discoveryFile("/sitemap.xml", { ...ctx, connect, view: { ...ctx.view, version } });
  const failed = await read(10);
  expect(failed.status).toBe(503);
  expect(failed.headers.get("Retry-After")).toBe("120");
  const [first, second] = await Promise.all([read(10), read(10)]);
  const xml = await first.text();
  expect(xml).toContain("/de/leistungen/101688305-");
  expect(xml).toContain("/de/orte/10577-rathenow/");
  expect(xml).toBe(await second.text());
  expect(connect).toHaveBeenCalledTimes(2);
  expect((await read(11)).status).toBe(200);
  expect(connect).toHaveBeenCalledTimes(3);
});
