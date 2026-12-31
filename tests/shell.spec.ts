import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("Startseite, Sprunglink und Hilfe", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByText("Zum Inhalt")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
  await expect(page.getByRole("button", { name: "Für Unternehmen" })).toBeVisible();
  await expect(page.locator(".popular .row")).toHaveCount(4);
  await page.getByRole("link", { name: "Hilfe", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Hilfe und Kontakt" })).toBeVisible();
  await expect(page.locator("main")).toBeFocused();
  await page.getByText("Warum wird mir keine zuständige Stelle angezeigt?").click();
  await expect(page.getByText(/Prüfen Sie zunächst/)).toBeVisible();
});
test("A–Z, Detail und Sprache", async ({ page }) => {
  await page.goto("/?area=10577");
  await page.getByRole("link", { name: "W", exact: true }).click();
  await page.getByRole("link", { name: /Wohngeld erstmalig/ }).click();
  await expect(page.getByRole("heading", { name: "Zuständige Stelle" })).toBeVisible();
  await page.getByRole("link", { name: "English" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { name: "Responsible office" })).toBeVisible();
  await expect(page.locator(".region")).toContainText("Rathenow");
});
test("Alle Ansichten sind zugänglich und passen in die Fensterbreite", async ({ page }) => {
  for (const name of [
    "start",
    "suche",
    "az",
    "karte",
    "hilfe",
    "behoerden",
    "privat",
    "unternehmen",
    "orte",
    "detail",
  ]) {
    await page.goto(name === "detail" ? "/?service=101688305" : `/?page=${name}`);
    await expect(page.locator("h1")).toHaveCount(1);
    await page.evaluate(() => document.fonts.ready.then(() => true));
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      name,
    ).toBe(true);
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(violations.map((v) => [name, v.id, v.nodes[0]?.target])).toEqual([]);
  }
});

test("Karte und Liste wählen dieselbe Gemeinde", async ({ page }) => {
  for (const selector of [".municipal-map", ".map-layout .info"]) {
    await page.goto("/?page=karte");
    await page
      .locator(selector)
      .getByRole("link", { name: /Falkensee/ })
      .click();
    await expect(page).toHaveURL(/area=10688/);
    await expect(page.locator(".region")).toContainText("Falkensee");
  }
});

test("Footer führt zum Landkreis und zur Lizenz", async ({ page }) => {
  await page.goto("/");
  const footer = page.locator("footer");
  for (const [name, path] of Object.entries({
    Homepage: "",
    Kontakt: "kontakt",
    Impressum: "impressum",
    Datenschutz: "datenschutz",
    Barrierefreiheit: "barrierefreiheit",
  })) {
    await expect(footer.getByRole("link", { name, exact: true })).toHaveAttribute(
      "href",
      `https://www.havelland.de/${path}`,
    );
  }
  await expect(footer.getByRole("link", { name: "Lizenz" })).toHaveAttribute(
    "href",
    "https://github.com/smart-village-solutions/sva-serviceportal",
  );
  await footer.getByRole("link", { name: "EUPL-1.2" }).click();
  await expect(page.locator("body")).toContainText("EUROPEAN UNION PUBLIC LICENCE v. 1.2");
});

test("Das Havelbild reicht auf allen Bildschirmgrößen bis an den Rand und endet vor dem Text", async ({
  page,
}) => {
  await page.goto("/");
  const image = page.locator(".hero-landscape");
  await expect(image).toBeVisible();
  await image.evaluate((img) => (img as HTMLImageElement).decode());
  const selected = await image.evaluate((img) => (img as HTMLImageElement).currentSrc);
  expect(selected).toMatch(/-(480|800|1120|1792)\.webp$/);
  const bytes = await page.evaluate(
    (src) =>
      performance
        .getEntriesByName(src)
        .map((entry) => (entry as PerformanceResourceTiming).encodedBodySize),
    selected,
  );
  expect(bytes).toHaveLength(1);
  expect(bytes[0]).toBeGreaterThan(0);
  expect(bytes[0]).toBeLessThan(300_000);
  const hero = await page.locator(".hero").boundingBox();
  const picture = await image.boundingBox();
  const title = await page.locator(".hero h1").boundingBox();
  if (!hero || !picture || !title) throw Error("Startseite unvollständig");
  expect(picture.width).toBeCloseTo(hero.width);
  expect(picture.x).toBeCloseTo(hero.x);
  expect(picture.y).toBeCloseTo(hero.y);
  expect(picture.y + picture.height).toBeLessThanOrEqual(title.y);
  await expect(image).toHaveCSS("mask-image", /linear-gradient/);
});

test("Karte und Liste decken alle Gemeinden, Ämter und Ortsteile ab", async ({ page }) => {
  await page.goto("/?area=10577&page=karte");
  const pins = page.locator(".municipal-map a");
  await expect(pins).toHaveCount(26);
  await expect(page.locator(".map-credit")).toContainText("Kartografisch aufbereitet");
  await expect(page.locator(".map-credit a")).toHaveText([
    "BKG",
    "dl-de/by-2-0",
    "Datenquellen (PDF)",
  ]);
  expect(
    await pins.evaluateAll((nodes) =>
      nodes.every((node) => {
        const path = node.querySelector("path");
        const pin = node.querySelector("circle");
        return (
          path &&
          pin &&
          path.isPointInFill(new DOMPoint(pin.cx.baseVal.value, pin.cy.baseVal.value))
        );
      }),
    ),
  ).toBe(true);
  const ids = async (selector: string) =>
    page
      .locator(selector)
      .evaluateAll((links) =>
        links.map((a) =>
          new URL(a.getAttribute("href") ?? "", location.href).searchParams.get("area"),
        ),
      );
  const fromMap = await ids(".municipal-map a");
  expect(new Set(fromMap).size).toBe(26);
  expect(await ids(".town-list a")).toEqual(fromMap);
  await expect(page.locator(".location-list").first().locator("a")).toHaveCount(3);
  await expect(page.locator(".location-list").last().locator("a")).toHaveCount(112);
  await expect(page.locator(".pin[aria-current]")).toHaveAccessibleName(/Rathenow/);
  await page.getByRole("link", { name: "Elstal (Wustermark)" }).click();
  await expect(page).toHaveURL(/area=10687/);
  await expect(page.locator(".region")).toContainText("Elstal (Wustermark)");
});

test("Gleichnamige Ortsteile behalten ihre eigenen Gebiets-IDs", async ({ page }) => {
  await page.goto("/?page=orte");
  for (const [label, id] of [
    ["Buckow (Milower Land)", "10561"],
    ["Buckow (Nennhausen)", "10660"],
  ] as const) {
    await expect(page.getByRole("link", { name: label, exact: true })).toHaveAttribute(
      "href",
      `/?area=${id}`,
    );
  }
});
