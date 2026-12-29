import { expect, test } from "@playwright/test";

test("Hilfe behält Ortsbezug und öffnet verlinkte Fragen sowie denselben Einstellungsdialog", async ({
  page,
}) => {
  await page.goto("/de/orte/10577-rathenow/hilfe/#ortsbeispiele");
  await expect(page.locator("#ortsbeispiele table")).toBeVisible();
  await expect(page.locator("#ortsbeispiele tbody tr")).toHaveCount(6);
  await expect(page.locator("main details")).toHaveCount(26);
  await page.locator("#einstellungen summary").press("Enter");
  const settings = page.getByRole("button", { name: "Barrierefreiheitseinstellungen öffnen" });
  await settings.click();
  await page.getByRole("radio", { name: "150 %" }).check();
  await page.keyboard.press("Escape");
  await expect(settings).toBeFocused();
  await expect(page.locator("html")).toHaveAttribute("data-scale", "150");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator("#ort-wechseln summary").click();
  await page.getByRole("link", { name: "Alle Orte anzeigen" }).click();
  await expect(page.locator(".region")).toContainText("Rathenow");
});

test("Kontaktwege sind sichtbar und bleiben beim jeweiligen Portal", async ({ page }) => {
  await page.goto("/en/hilfe/");
  await page.locator('.help-jumps a[href="#kontakt"]').click();
  await expect(page.locator("#kontakt")).toBeInViewport();
  await expect(page.locator('main a[href="tel:033855510"]')).toBeVisible();
  await expect(page.locator('main a[href="mailto:landkreis@havelland.de"]')).toBeVisible();
  await expect(page.getByRole("link", { name: "Send feedback" })).toHaveAttribute(
    "href",
    "mailto:feedback@portal.example",
  );
  await page.goto("http://b.localhost:4193/de/hilfe/");
  await expect(page.locator("main h1")).toHaveText("Hilfe und Kontakt");
  await expect(
    page.locator('main a[href*="havelland"],main a[href^="mailto:"],main a[href^="tel:"]'),
  ).toHaveCount(0);
});
