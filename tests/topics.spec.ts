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
