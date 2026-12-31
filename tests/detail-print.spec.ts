import { expect, test } from "@playwright/test";

const service = "/?service=101688305";

test("SP-007 · Drucken erhält Ortskontext, Kontakte und Anwendungen ohne Bedienelemente", async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.print = () => {
      document.documentElement.dataset.printRequested = "yes";
    };
  });
  await page.goto(`${service}&area=10688`);
  const region = page.locator(".print-region");
  await expect(region).toBeHidden();
  await page.getByRole("button", { name: "Drucken", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-print-requested", "yes");
  await page.evaluate(() => {
    document.documentElement.dataset.theme = "dark";
  });
  await page.emulateMedia({ media: "print" });
  await expect(region).toBeVisible();
  await expect(region).toContainText("Falkensee");
  await expect(page.locator("#service-title")).toHaveCSS("color", "rgb(17, 17, 17)");
  await expect(
    page.locator(
      "header:visible, footer:visible, #leistung :is(nav, .office-map, button, [data-feedback], .back-to-top):visible",
    ),
  ).toHaveCount(0);
  await expect(page.getByText(/Montag 9 bis 12 Uhr/)).toBeVisible();
  await expect(page.getByText(/kontakt@falkensee.example/)).toBeVisible();
  await expect(page.locator(".application a:visible")).toHaveCount(2);
  await expect(page.locator("#leistung")).not.toContainText("BUS-BB");
  expect(await page.locator("#leistung").innerText()).not.toContain("art=miete");
});

test("SP-007 · Druck zeigt allgemeines Gebiet und Teilfehler", async ({ page }) => {
  await page.emulateMedia({ media: "print" });
  await page.goto(service);
  await expect(page.locator(".print-region")).toContainText("Gebiet");
  await expect(page.locator(".application")).toHaveCount(0);
  await page.goto(`${service}&area=10640`);
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Beschreibung" })).toBeVisible();
});

test("SP-007 · Druck zeigt mehrere Stellen gleichwertig", async ({ page }) => {
  await page.goto("http://127.0.0.1:4194/?service=108306159&area=10651");
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("#stelle > .office > h3:visible")).toHaveText([
    "Straßenverwaltung",
    "Gemeinde Brieselang",
  ]);
});

test("SP-007 · A4-Druck mit Tabellen, Formularen und langen Verweisen", async ({ page }, info) => {
  await page.goto("http://127.0.0.1:4194/?area=10577&service=99009");
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("#formulare")).toBeVisible();
  await expect(page.locator("#formulare > a").first()).toHaveCSS("display", "block");
  await expect(page.locator(".entry-heading span + strong").first()).not.toHaveCSS(
    "margin-inline-start",
    "0px",
  );
  await expect(page.locator("table tbody tr:visible")).toHaveCount(2);
  await expect(page.locator(".service-table").first()).toHaveCSS("overflow-x", "visible");
  await page.locator(".service-body").evaluate((body) => {
    const list = document.createElement("ol");
    for (let i = 1; i <= 150; i++) {
      const link = document.createElement("a");
      link.href = "https://amt.example/quelle";
      link.textContent = `Quelle ${i} – ${"Langtext".repeat(12)}`;
      const item = document.createElement("li");
      item.append(link);
      list.append(item);
    }
    body.append(list);
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= document.documentElement.clientWidth,
    ),
  ).toBe(true);
  if (info.project.name === "Desktop") {
    const pdf = await page.pdf({ preferCSSPageSize: true, path: info.outputPath("leistung.pdf") });
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
    await info.attach("Leistungsdruck", { body: pdf, contentType: "application/pdf" });
  }
});
