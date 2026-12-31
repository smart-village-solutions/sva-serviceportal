import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { chooseLocation } from "./location";

test("Suche, Ortswechsel und Neuladen", async ({ page }) => {
  const methods: string[] = [];
  const requests: string[] = [];
  page.on("request", (req) => {
    if (req.url().includes("Wohngeld")) requests.push("url");
    if (req.postData()?.includes("Wohngeld")) methods.push(req.method());
    if (new URL(req.url()).hostname !== "127.0.0.1" || "x-api-key" in req.headers())
      requests.push(req.resourceType());
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.getByLabel("Ihr Anliegen").fill("Wohngeld");
  await page.getByRole("button", { name: "Suchen" }).click();
  await page.getByRole("link", { name: /Wohngeld erstmalig/ }).click();
  await expect(
    page.locator("#stelle").getByRole("button", { name: "Ort auswählen" }),
  ).toBeVisible();
  expect(page.url()).not.toContain("Wohngeld");
  for (const [town, office] of [
    ["Rathenow", "Sachgebiet 50.1"],
    ["Falkensee", "144 Wohnen"],
  ] as const) {
    await chooseLocation(page, town);
    await expect(page.getByText(office, { exact: false })).toBeVisible();
  }
  await page.reload();
  await expect(page.getByText(/144 Wohnen/)).toBeVisible();
  await expect(page.getByText(/50\.1/)).toHaveCount(0);
  expect(requests).toEqual([]);
  expect(methods).toEqual(["POST"]);
});
test("Leere Treffer und alternative Suche für Unternehmen", async ({ page }) => {
  await page.goto("/?area=10603");
  await page.getByLabel("Ihr Anliegen").fill("unbekannt");
  await page.getByLabel("Ihr Anliegen").press("Enter");
  await expect(page.getByText(/0 Treffer/)).toBeVisible();
  await page.getByLabel("Ihr Anliegen").fill("Gewerbe");
  await page.getByLabel("Ihr Anliegen").press("Enter");
  await page.getByRole("link", { name: "Gewerbe anmelden" }).click();
  await expect(page.getByText(/Stadt Rathenow/)).toBeVisible();
  await expect(page.locator(".region")).toContainText("Rhinow");
});
test("Startseite ohne horizontales Scrollen und axe-Befund", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready.then(() => true));
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  await page.screenshot({ path: test.info().outputPath("start.png"), fullPage: true });
});
