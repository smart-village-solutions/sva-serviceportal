import { expect, test } from "@playwright/test";

test("Behörden nach Standort mit Buchstabe, zweiter Seite, Kontakt und Rückweg", async ({
  page,
}) => {
  await page.goto("/?page=behoerden&area=10577");
  const items = page.locator(".office-list a");
  await expect(items).toHaveCount(20);
  await page.getByRole("link", { name: "B", exact: true }).click();
  await expect(page.locator(".letters .current")).toHaveText("B");
  await page.getByRole("link", { name: "Weiter", exact: true }).click();
  await expect(items).toHaveCount(1);
  await expect(items.first()).toContainText("Beispielstelle 21");
  await items.first().click();
  await expect(page.locator(".office h3")).toHaveText("Beispielstelle 21");
  await expect(page.locator('.office a[href="tel:03385000000"]')).toBeVisible();
  await expect(page.locator(".office")).toContainText("Montag 08:00");
  await page.getByRole("link", { name: "Zurück zum Behördenverzeichnis" }).click();
  await expect(page.locator(".letters .current")).toHaveText("B");
  await expect(page.locator(".pagination")).toContainText("2 / 2");
  await expect(items).toHaveCount(1);
  await items.first().click();
  await page.locator("button.place").click();
  await page.getByRole("dialog").getByRole("button", { name: "Falkensee", exact: true }).click();
  await expect(items).toHaveCount(1);
  await expect(items.first()).toContainText("Beispielstelle Falkensee");
  await expect(page.locator(".office")).toHaveCount(0);
});

test("Stellen außerhalb des Gebiets und fehlende Standorte bleiben unterscheidbar", async ({
  page,
}) => {
  const missing = await page.goto("/?page=behoerden&area=10688&office=7001");
  expect(missing?.status()).toBe(404);
  await expect(page.getByRole("alert")).toContainText("nicht im Verzeichnis");
  await expect(page.locator(".office")).toHaveCount(0);
  const empty = await page.goto("/?page=behoerden&area=10678&lang=en");
  expect(empty?.status()).toBe(200);
  await expect(page.getByText("No offices are listed for this selection.")).toBeVisible();
  await expect(page.locator("main")).not.toContainText("Beispielstelle");
});

test("Direktaufruf des Standortverzeichnisses ohne JavaScript", async ({ request }) => {
  const result = await request.get("/de/behoerden/");
  expect(result.status()).toBe(200);
  expect(await result.text()).toContain("Beispielstelle 01");
});
