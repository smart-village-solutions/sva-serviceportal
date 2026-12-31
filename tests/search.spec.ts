import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

async function enter(page: Page, query: string) {
  const input = page.getByLabel("Ihr Anliegen");
  await input.fill(query);
  await input.press("Enter");
}

test("Gebiete bleiben bis zur Tastaturauswahl getrennt", async ({ page }) => {
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Ort wählen" });
  await trigger.click();
  const modal = page.getByRole("dialog");
  const field = modal.getByRole("searchbox");
  await field.fill("Nennhausen");
  await field.press("Enter");
  await expect(modal.getByRole("button", { name: /Amt · Havelland/ })).toBeVisible();
  const town = modal.getByRole("button", { name: /Gemeinde · Nennhausen/ });
  await expect(town).toBeVisible();
  expect(page.url()).not.toContain("area=");
  const report = await new AxeBuilder({ page })
    .include("dialog")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(report.violations.map((v) => v.id)).toEqual([]);
  await field.focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press("Tab");
  await expect(town).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/area=10659/);
  await expect(page.locator(".region")).toContainText("Gemeinde Nennhausen");
  await page.getByRole("button", { name: "Ort ändern" }).click();
  await field.fill("14641");
  await field.press("Enter");
  await expect(modal.locator(".town-options button")).toHaveCount(2);
  await expect(page).toHaveURL(/area=10659/);
  await field.fill("Fremdort");
  await field.press("Enter");
  await expect(modal.getByText(/Kein passender Ort/)).toBeVisible();
  await field.fill("Semlin");
  await field.press("Enter");
  await modal.getByRole("button", { name: /Ortsteil · Rathenow/ }).click();
  await expect(page).toHaveURL(/area=10578/);
});
test("Ortswechsel, Rückkehr und flüchtige Suche", async ({ page, context }) => {
  await page.goto("/");
  await enter(page, "Wohngeld");
  await expect(page.getByText(/1 Treffer für/)).toBeVisible();
  const hit = page.getByRole("link", {
    name: "Wohngeld erstmalig oder neu beantragen",
    exact: true,
  });
  await expect(hit).toHaveAccessibleDescription(
    "Sie können einen Zuschuss zu Ihren Wohnkosten beantragen.",
  );
  await expect(hit.locator(".service-summary")).toBeVisible();
  await expect(hit.locator("strong, a")).toHaveCount(0);
  await hit.click();
  await expect(page.getByRole("heading", { name: "Zuständige Stelle" })).toBeVisible();
  await page.getByRole("button", { name: "Ort wählen" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Rathenow", exact: true }).click();
  await expect(page.getByText(/Sachgebiet 50.1/)).toBeVisible();
  await page.getByRole("link", { name: "Zurück zu den Treffern" }).click();
  await expect(page.getByLabel("Ihr Anliegen")).toHaveValue("Wohngeld");
  await expect(page).toHaveURL(/area=10577/);
  await expect(hit.locator(".service-summary")).toBeVisible();
  const other = await context.newPage();
  await other.goto(page.url());
  await expect(other.getByLabel("Ihr Anliegen")).toHaveValue("");
  await expect(other.getByText(/Treffer für/)).toHaveCount(0);
  await other.close();
  await page.goto("/");
  await expect(page.locator(".region")).toContainText("Gebiet: Havelland");
});
test("Englische BUS-Suche und weitere Ergebnisseiten", async ({ page }) => {
  await page.goto("/?lang=en");
  await page.getByLabel("Your request").fill("housing benefit");
  await page.getByLabel("Your request").press("Enter");
  await expect(page.locator('ul[lang="en"] .row .service-summary')).toHaveText(
    "Get help with your housing costs.",
  );
  await expect(page.getByRole("link", { name: "Apply for housing benefit" })).toBeVisible();
  await page.goto("/");
  await enter(page, "test-pages");
  await expect(page.locator(".row .service-summary")).toHaveCount(0);
  await page.getByRole("link", { name: "Weiter", exact: true }).click();
  await expect(page.getByRole("link", { name: "Testleistung 21" })).toBeVisible();
  await expect(page.locator(".rows a")).toHaveCount(2);
  await expect(page.getByRole("link", { name: "Testleistung 20" })).toHaveCount(0);
  await page.getByRole("link", { name: "Zurück", exact: true }).click();
  await expect(page.locator(".rows a")).toHaveCount(20);
});
test("Ortspflicht vor der Suche und gültiger Direktlink", async ({ page }) => {
  await page.goto("http://strict.localhost:4193/");
  await expect(page.getByLabel("Ihr Anliegen")).toHaveCount(0);
  await page.getByRole("combobox").selectOption("10577");
  await page.getByRole("button", { name: "Ort übernehmen" }).click();
  await expect(page.getByLabel("Ihr Anliegen")).toBeVisible();
  await page.goto("http://strict.localhost:4193/?area=10688&service=101688305");
  await expect(page.getByText(/144 Wohnen/)).toBeVisible();
});
