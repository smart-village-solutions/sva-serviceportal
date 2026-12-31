import AxeBuilder from "@axe-core/playwright";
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
  ).toContainText("Brieselang");
  await expect(page.locator("main")).not.toContainText("BUS-BB");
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
  const options = page.getByRole("option");
  await input.fill("Wo");
  await expect(options).toHaveCount(0);
  await input.fill("Wohn");
  await expect(options).toHaveText(["Wohngeld erstmalig oder neu beantragen", "Wohnsitz anmelden"]);
  await expect(input).toHaveValue("Wohn");
  await input.press("ArrowDown");
  await expect(options.first()).toHaveAttribute("aria-selected", "true");
  await input.press("Escape");
  await expect(input).toHaveValue("Wohn");
  await expect(options).toHaveCount(0);
  await input.fill("Str");
  await expect(options).toHaveText(["Streetworker"]);
  await options.first().click();
  await expect(input).toHaveValue("Streetworker");
  await expect(input).toBeFocused();
  await expect(options).toHaveCount(0);
});

test("Suchfeld behält beim Tippen mit Mauszeiger die Textposition", async ({ page }, info) => {
  await page.goto("/?page=suche");
  const field = page.locator("#anliegen");
  await field.focus();
  await page.mouse.move(1, 1);
  await field.fill("Wo");
  const geometry = () =>
    field.evaluate((el) => {
      const css = getComputedStyle(el);
      const rect = el.getBoundingClientRect();
      return [rect.y, rect.height, css.padding, css.borderWidth, css.lineHeight];
    });
  const before = await geometry();
  await field.hover();
  await field.pressSequentially("hn");
  const list = page.getByRole("listbox");
  await expect(list).toBeVisible();
  expect(await geometry()).toEqual(before);
  const bounds = await field.boundingBox();
  const box = await list.boundingBox();
  expect(bounds?.width).toBe((await page.locator(".search .kern-form-input").boundingBox())?.width);
  expect(box?.width).toBe(bounds?.width);
  expect(box?.x).toBe(bounds?.x);
  await list.screenshot({ path: info.outputPath("vorschlaege.png") });
  await field.press("ArrowUp");
  await field.press("Enter");
  await expect(field).toHaveValue("Wohnsitz anmelden");
  await expect(list).toBeHidden();
  await field.press("Enter");
  await expect(page.locator("main .row")).toHaveText(["Wohnsitz anmelden"]);
});

test("Freitextsuche per Schaltfläche bleibt mit offener Liste erreichbar", async ({ page }) => {
  await page.goto("/?page=suche");
  const field = page.locator("#anliegen");
  await field.fill("Wohn");
  await expect(page.getByRole("option")).toHaveCount(2);
  const report = await new AxeBuilder({ page })
    .include("form.search")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(report.violations.map((v) => v.id)).toEqual([]);
  await page.getByRole("button", { name: "Suchen", exact: true }).click();
  await expect(page.locator("main .row")).toHaveCount(2);
  await expect(field).toHaveValue("Wohn");
});
