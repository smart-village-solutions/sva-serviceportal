import { expect, test } from "@playwright/test";

test.use({ javaScriptEnabled: false });
test("Leistungsinhalt, Zuständigkeit und bevorzugte Adresse ohne Skripte", async ({ page }) => {
  await page.goto("/?area=10577&page=az&service=101688305");
  const preferred = page.locator('link[rel="canonical"]');
  const url = await preferred.getAttribute("href");
  expect(url).toContain("/de/orte/10577-rathenow/leistungen/101688305-");
  expect((await page.goto(url ?? ""))?.status()).toBe(200);
  await expect(preferred).toHaveAttribute("href", url ?? "");
  await expect(page.locator("main article h1")).toContainText("Wohngeld");
  await expect(page.locator("article section#stelle section h3").first()).toBeVisible();
  const ld = JSON.parse(
    (await page.locator('head script[type="application/ld+json"]').textContent()) ?? "",
  );
  expect(ld.mainEntity).toMatchObject({
    "@type": "GovernmentService",
    identifier: "101688305",
    areaServed: { name: "Rathenow" },
  });
  expect(ld.breadcrumb["@type"]).toBe("BreadcrumbList");
  expect(ld.url).toBe(url);
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute("content", url ?? "");
  await expect(page.locator('link[hreflang="en"]')).toHaveCount(0);
  await page.goto("/?area=10688&service=101688305");
  await expect(preferred).toHaveAttribute("href", /10688-falkensee/);
});
test("Sprachen, Suchbereiche, Listen und Fehlerstatus", async ({ page }) => {
  await page.goto("/en/hilfe/");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator('link[hreflang="de"]')).toHaveAttribute("href", /de\/hilfe\/$/);
  await page.goto("/de/");
  await expect(page.locator("main search form").first()).toBeVisible();
  await expect(page.locator("ul.rows li a").first()).toBeVisible();
  await page.goto("/?page=suche");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  const response = await page.goto("/de/orte/999999-unbekannt/");
  expect(response?.status()).toBe(404);
  expect(response?.headers()["x-robots-tag"]).toBe("noindex");
});
test("Vorschau sperrt Crawler und gibt eine bereinigte Sitemap aus", async ({ request }) => {
  expect(await (await request.get("/robots.txt")).text()).toContain("User-agent: *\nDisallow: /");
  expect(await (await request.get("/llms.txt")).text()).toContain("/de/orte/");
  const xml = await (await request.get("/sitemap.xml")).text();
  expect(xml).toContain("/de/leistungen/101688305-");
  expect(xml).toContain("/de/orte/10577-rathenow/");
  expect(xml).not.toMatch(/ref=|suche\/|b\.localhost/);
});

test("Testbetrieb bleibt ohne sichtbaren Freigabehinweis und ohne Indexierung", async ({
  page,
}) => {
  for (const host of ["http://127.0.0.1:4193", "http://127.0.0.1:4194"]) {
    for (const lang of ["de", "en"]) {
      await page.goto(`${host}/?area=10577&service=101688305${lang === "en" ? "&lang=en" : ""}`);
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      await expect(page.locator("article h1")).toBeVisible();
      await expect(page.locator("body")).not.toContainText(
        /Testbetrieb|Test portal|amtliche Auskunft|official information|official use|lokales Testziel/i,
      );
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    }
  }
});
