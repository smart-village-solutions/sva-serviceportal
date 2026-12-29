import { expect, test } from "@playwright/test";

const host = "http://127.0.0.1:4194";
test("TSA · Gebiet, strukturierte Angaben, Parameter und Sichtbarkeit", async ({ page }) => {
  for (const [area, fee, other] of [
    ["10577", "5 EUR – 25 EUR", "40 EUR"],
    ["10688", "40 EUR", "5 EUR – 25 EUR"],
  ] as const) {
    const response = await page.goto(`${host}/?area=${area}&service=99009`);
    expect(response?.status()).toBe(200);
    expect(await response?.text()).not.toMatch(
      /nur-intern|synthetic-http-test|Verborgen|Anonymisiert|Fremdgebiet|Fremdstelle|Zusatzkriterium|person-a/,
    );
    const main = page.locator("main");
    for (const value of [
      fee,
      "Es können Gebühren entstehen.",
      "2027-01-01 – 2027-02-01",
      "1 TAG – 4 TAG",
      "Testausweis",
      "Onlinezahlung erforderlich",
      "Testkontakt",
      "Zentrales Formular",
      "Örtliches Formular",
    ])
      await expect(main).toContainText(value);
    await expect(main).not.toContainText(other);
    await expect(page.locator(".application a")).toHaveAttribute(
      "href",
      `${host}/beispiel.html?gebiet=${area}&art=antrag%20stellen#formular`,
    );
  }
});
test("TSA · Linkausfall lässt Kontakte und Formulare erreichbar", async ({ page }) => {
  const response = await page.goto(`${host}/?area=10577&service=99010`);
  expect(await response?.text()).not.toMatch(/interner-fehlertext|nur-intern|synthetic-http-test/);
  await expect(page.locator(".application a")).toHaveCount(0);
  await expect(page.getByText("Ein Antragslink ist derzeit nicht verfügbar.")).toBeVisible();
  await expect(page.locator("#stelle")).toContainText("Testkontakt");
  await expect(page.locator("#formulare")).toBeVisible();
});
