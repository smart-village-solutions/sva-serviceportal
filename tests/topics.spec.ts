import { expect, test } from "@playwright/test";

test("Themen führen nur über BUS-Zuordnungen zur Leistung und zurück", async ({ page }) => {
  for (const [path, group, title, name] of [
    ["privat", "Bauen und Wohnen", "Wohnen und Umzug", "Wohngeld"],
    ["unternehmen", "Unternehmensstart und Gewerbezulassung", "Anmeldepflichten", "Gewerbe"],
  ] as const) {
    await page.goto(`/?page=${path}&area=10577`);
    await page.getByRole("link", { name: group, exact: true }).click();
    await page.getByRole("link", { name: title, exact: true }).click();
    await expect(page.locator("main h1")).toHaveText(title);
    await page.locator("main .row").click();
    await expect(page.locator("h1")).toContainText(name);
    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
    expect(canonical).toMatch(/orte\/10577-rathenow\/leistungen\//);
    const script = page.locator('script[type="application/ld+json"]');
    await expect(script).toHaveCount(1);
    const data = JSON.parse((await script.textContent()) ?? "");
    expect(data.mainEntity["@type"]).toBe("GovernmentService");
    expect(data.mainEntity.url).toBe(canonical);
    await page.getByRole("link", { name: "Zurück zu den Themen" }).click();
    await expect(page.locator("main h1")).toHaveText(title);
    await expect(page.locator(".region")).toContainText("Rathenow");
  }
});

test("Themen sind nur für den passenden Ort und die jeweilige Zielgruppe verfügbar", async ({
  page,
}) => {
  await page.goto("/en/orte/10577-rathenow/privat/");
  await page.getByRole("link", { name: "Beratung" }).click();
  await expect(page.getByRole("link", { name: "Streetworker" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Services for this topic" })).toBeVisible();
  await page.goto("/?page=privat&area=10688&topic=90001");
  await expect(page.locator("main")).toContainText("keine passenden Zuordnungen");
  await expect(page.locator("main .row")).toHaveCount(0);
  await page.goto("/?page=unternehmen&area=10577&topic=109394482");
  await expect(page.locator("main")).not.toContainText("Wohngeld");
});

test("Startseite zeigt örtliche Beispiele, Anzahl und beide Zielgruppen", async ({ page }) => {
  await page.goto("/?area=10577");
  const home = page.locator(".home-topics");
  const housing = home.getByRole("link", { name: "Bauen und Wohnen", exact: true });
  await expect(housing).toHaveAccessibleDescription("Wohnen und Umzug 1 Leistung");
  await expect(home.getByRole("link", { name: "Beratung" })).toBeVisible();
  await expect(home.getByRole("link", { name: "Alle Lebenslagen (2)" })).toBeVisible();
  await home.screenshot({ path: test.info().outputPath("themen-start.png") });
  await home.getByRole("button", { name: "Für Unternehmen" }).press("Enter");
  await expect(housing).toHaveCount(0);
  await home.getByRole("link", { name: "Unternehmensstart und Gewerbezulassung" }).click();
  await page.getByRole("link", { name: "Anmeldepflichten" }).click();
  await expect(page.locator(".service-office")).toContainText("Ordnung und Gewerbe");
  await expect(page.locator(".region")).toContainText("Rathenow");
});

test("Leistungskacheln zeigen Kurztext und wechseln die zuständige Stelle", async ({ page }) => {
  await page.goto("/?area=10577&page=privat&topic=109394482");
  const tile = page.locator(".service-tiles");
  await expect(tile.locator(".service-summary")).toContainText("Zuschuss zu den Wohnkosten");
  await expect(tile.locator(".service-office")).toContainText("Sachgebiet 50.1");
  await expect(tile.getByRole("link")).toHaveCount(1);
  await tile.screenshot({ path: test.info().outputPath("leistung.png") });
  await page.locator(".region button.place").click();
  await page.getByRole("dialog").getByRole("button", { name: "Falkensee", exact: true }).click();
  await expect(tile.locator(".service-office")).toContainText("Falkensee");
  await expect(tile).not.toContainText("Sachgebiet 50.1");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
