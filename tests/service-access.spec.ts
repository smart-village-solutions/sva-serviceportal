import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { chooseLocation } from "./location";

test("Örtlicher Antrag und Detail sind getrennt erreichbar", async ({ page }) => {
  await page.goto("/?area=10640&page=suche");
  const field = page.getByLabel("Ihr Anliegen");
  await field.fill("Gewerbe");
  await field.press("Enter");
  const link = page.getByRole("link", { name: /Zum Online-Antrag/ });
  await expect(link).toHaveAttribute("href", "/beispiel.html?art=gewerbe&area=10640");
  await expect(page.locator(".list-access small")).toHaveCount(0);
  await expect(link).toHaveAccessibleName(/Beispiel für einen Onlinedienst · Neuer Tab/);
  await expect(link).toHaveAttribute("rel", "noopener noreferrer");
  await expect(link).toHaveAttribute("referrerpolicy", "no-referrer");
  await expect(page.getByText("Vollständig online möglich")).toBeVisible();
  await expect(page.locator("main .rows")).toBeVisible();
  await expect(page.locator(".row .service-summary")).toHaveText(
    "Melden Sie den Beginn Ihrer gewerblichen Tätigkeit an.",
  );
  const report = await new AxeBuilder({ page })
    .include("main .rows")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(report.violations.map((v) => v.id)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator("main .rows").screenshot({ path: test.info().outputPath("treffer.png") });
  await page.locator("main .row").first().focus();
  await page.keyboard.press("Tab");
  await expect(link).toBeFocused();
  await chooseLocation(page, "Rathenow");
  await expect(page.locator(".region")).toContainText("Rathenow");
  await expect(link).toHaveCount(0);
  await expect(page.getByText("Vollständig online möglich")).toHaveCount(0);
  await expect(page.locator("main .row").first()).toContainText("Gewerbe");
});

test("Geschäftslage und Lebenslage behalten die örtliche Auswahl", async ({ page }) => {
  await page.goto("/?area=10640&page=unternehmen&topic=109397141");
  await expect(page.locator(".service-tiles .list-access a")).toBeVisible();
  await page.locator(".service-tiles").screenshot({ path: test.info().outputPath("themen.png") });
  await page.goto("/?area=10577&page=privat&topic=109394482");
  await expect(page.locator(".service-tiles .row")).toContainText("Wohngeld");
  await expect(page.locator(".list-access a")).toHaveCount(0);
  await page.locator(".service-tiles .row").click();
  for (const name of [/Mietzuschuss Erstantrag/, /Lastenzuschuss Erstantrag/]) {
    await expect(page.getByRole("link", { name })).toBeVisible();
  }
});

test("Externe Website übergibt den Wohnort ohne fremde Zieladresse", async ({
  page,
  request,
  baseURL,
}) => {
  await page.setContent(
    `<form action="${baseURL}/einstieg" method="post"><input name="ort" value="Premnitz"><input name="leistung" value="100036813"><button>Serviceportal öffnen</button></form>`,
  );
  await page.getByRole("button").click();
  await expect(page.locator(".region")).toContainText("Premnitz");
  await expect(page.locator(".service-actions a")).toHaveAttribute(
    "href",
    "/beispiel.html?art=gewerbe&area=10640",
  );
  for (const ort of ["Nennhausen", "Unbekannt"]) {
    const result = await request.post("/einstieg", {
      form: { ort, leistung: "101688305" },
      maxRedirects: 0,
    });
    expect(result.status()).toBe(303);
    expect(result.headers().location).toBe("/de/leistungen/101688305/");
  }
  expect((await request.post("/einstieg", { form: { url: "https://example.org" } })).status()).toBe(
    400,
  );
});
