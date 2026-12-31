import { expect, test } from "@playwright/test";

const service = "/?service=101688305";

test("Ortswahl im Kontaktbereich gibt den Fokus zurück und erhält das Anliegen", async ({
  page,
}) => {
  await page.goto(service);
  const office = page.locator("#stelle");
  const choose = office.getByRole("button", { name: "Ort auswählen" });
  await choose.focus();
  await choose.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("searchbox")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(choose).toBeFocused();
  await choose.click();
  await dialog.getByRole("button", { name: "Falkensee", exact: true }).click();
  await expect(office).toContainText("kontakt@falkensee.example");
  await expect(office).toBeFocused();
  await expect(office).toBeInViewport();
  await expect(choose).toHaveCount(0);
  await expect(page.locator("#service-title")).toContainText("Wohngeld");
});

test("Inhalt bleibt erreichbar und folgt bei wenig Höhe dem Dokument", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1024 });
  await page.goto(service);
  const nav = page.locator(".contents");
  await expect(nav).toHaveCSS("position", "sticky");
  await page.setViewportSize({ width: 1280, height: 100 });
  await expect(nav).toHaveCSS("position", "static");
  await page.setViewportSize({ width: 320, height: 640 });
  const toggle = nav.getByRole("button", { name: "Auf dieser Seite" });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.press("Enter");
  await nav.locator(".office-jump").press("Enter");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#stelle")).toBeFocused();
  await expect(nav.locator('a[aria-current="location"]')).toHaveCount(1);
  await page.getByRole("link", { name: "Zum Seitenanfang", exact: true }).click();
  await expect(page.locator("#service-title")).toBeFocused();
});

test("Sprunglinks sind mobil auch ohne JavaScript erreichbar", async ({ browser, baseURL }) => {
  const page = await browser.newPage({
    baseURL,
    javaScriptEnabled: false,
    viewport: { width: 320, height: 640 },
  });
  try {
    await page.goto(service);
    await expect(page.locator(".office-jump")).toBeVisible();
    await page.locator(".office-jump").click();
    await expect(page.locator("#stelle")).toBeInViewport();
  } finally {
    await page.close();
  }
});

test("Der vollständige Teaser steht einmal unter dem Titel und entfällt in der Navigation", async ({
  page,
}) => {
  await page.goto(service);
  await expect(page.locator(".service-intro .lead")).toContainText(
    "Wohngeld ist ein Zuschuss zu den Wohnkosten.",
  );
  await expect(page.getByText(/Wohngeld ist ein Zuschuss/)).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "Teaser", exact: true })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Teaser", exact: true })).toHaveCount(0);
});
