import { expect, test } from "vitest";
import { robots } from "./discovery.server";
import { parsePath, publicPath, rewrite } from "./public-path";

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
