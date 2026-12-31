import { expect, test } from "@playwright/test";

const host = "http://127.0.0.1:4194";
test("TSA · Gebiet, strukturierte Angaben, Parameter und Sichtbarkeit", async ({ page }) => {
  for (const [area, fee, other] of [
    ["10577", "5,00 € – 25,00 €", "40,00 €"],
    ["10688", "40,00 €", "5,00 € – 25,00 €"],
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
      "1 Tag – 4 Tage",
      area === "10577" ? "Stadt Rathenow" : "Stadt Falkensee",
      "Testkontakt",
      "Zentrales Formular",
      "Örtliches Formular",
    ])
      await expect(main).toContainText(value);
    await expect(main).not.toContainText(other);
    await expect(main).not.toContainText(
      /BUS-BB|Vertrauensniveau|Testausweis|Onlinezahlung erforderlich|Örtliche Ergänzung/,
    );
    await expect(main.locator(".service-section h2").filter({ hasText: /^Kosten/ })).toHaveCount(1);
    await expect(main.locator(".contents a").filter({ hasText: /Kosten/ })).toHaveCount(1);
    await expect(main.locator(".fee-block").filter({ hasText: fee })).toHaveCount(1);
    const fees = main.locator(".service-entries > li").filter({ hasText: "Gebühr" });
    await expect(fees).toHaveCount(3);
    for (const [index, path] of ["eins", "zwei", "eins"].entries()) {
      await expect(fees.nth(index).locator("a")).toHaveAttribute(
        "href",
        `https://amt.example/${path}`,
      );
    }
    await expect(main.getByRole("heading", { name: "Fristen", exact: true })).toHaveCount(1);
    const periods = main.locator(".service-entries > li").filter({ hasText: "Geltungsdauer" });
    await expect(periods.first()).toContainText("6 Jahre");
    await expect(periods.first()).toContainText("unter 24");
    await expect(periods.last()).toContainText("10 Jahre");
    await expect(periods.last()).toContainText("ab 24");
    await expect(main.locator("table tbody tr")).toHaveCount(2);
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
