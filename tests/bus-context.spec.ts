import { expect, test } from "@playwright/test";

test("Englischer Text erhält die örtlichen Angaben und die richtige kanonische URL", async ({
  page,
}) => {
  await page.goto("/?lang=en&area=10651&service=108306159");
  await expect(page.locator("h1[lang=en]")).toHaveText("Special use of roads");
  await expect(page.locator("link[rel=canonical]")).toHaveAttribute(
    "href",
    /\/en\/orte\/10651-brieselang\/leistungen\/108306159-/,
  );
  await expect(page.getByText("Road use requires a permit.")).toBeVisible();
  await expect(
    page.locator(".service-section[lang=de]").filter({ hasText: "Beispielgebühr" }),
  ).toContainText("Local information · BUS-BB");
});
test("Standort zeigt Zugang, Anfahrt und verlinkt nur die lokale Elternstelle", async ({
  page,
}) => {
  await page.goto("/?page=behoerden&area=10577&office=7001");
  const entry = page.locator("#stelle-7001");
  for (const part of [
    "Barrierefreier Zugang",
    "Kein Aufzug",
    "Besucherparkplatz",
    "gebührenfrei",
    "Marktplatz · Bus 17",
  ])
    await expect(entry).toContainText(part);
  await page.getByRole("link", { name: "Beispielstelle 02" }).click();
  await expect(page.locator("#stelle-7002")).toBeVisible();
});
test("Vorschläge aus dem BUS lassen die Eingabe unverändert", async ({ page }) => {
  await page.goto("/?area=10577");
  const input = page.locator("#anliegen");
  await input.fill("Woh");
  await expect(page.locator("#service-suggestions option")).toHaveAttribute(
    "value",
    "Wohngeld erstmalig oder neu beantragen",
  );
  await expect(input).toHaveValue("Woh");
  await input.fill("Str");
  await expect(page.locator("#service-suggestions option")).toHaveAttribute(
    "value",
    "Streetworker",
  );
});
