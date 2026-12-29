import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("Kopfzeile, Farbmodus und Sprache bleiben auf der Leistung verfügbar", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/?service=100036813&area=10577");
  const header = page.locator("header");
  await expect(header.locator(".brand")).toHaveText("Serviceportal Havelland");
  await expect(header.locator("nav a")).toHaveCount(5);
  await page.evaluate(() => document.fonts.ready);
  const centers = await header.evaluate((el) => {
    const nav = el.querySelector("nav")?.getBoundingClientRect();
    return nav
      ? Math.abs(nav.left + nav.width / 2 - el.getBoundingClientRect().width / 2)
      : Infinity;
  });
  expect(centers).toBeLessThan(1);
  await expect(header.getByRole("button", { name: "Anmeldung noch nicht verfügbar" })).toHaveCount(
    0,
  );
  await expect(page.locator("footer").getByRole("link", { name: "English" })).toHaveCount(0);
  await header.getByRole("button", { name: "Dunklen Modus einschalten" }).press("Enter");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await header.getByRole("link", { name: "English" }).click();
  await expect(header.locator(".region")).toContainText("Rathenow");
  await expect(page).toHaveURL(/service=100036813/);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await header.getByRole("link", { name: "Deutsch" }).click();
  await header.getByRole("button", { name: "Hellen Modus einschalten" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});
test("Dunkelmodus folgt Systemvorgabe und bleibt lesbar", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  for (const path of ["/", "/?page=az", "/?area=10577&service=101688305", "/?page=karte"]) {
    await page.goto(path);
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.evaluate(() => document.fonts.ready);
    const report = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(
      report.violations.map((v) => [v.id, v.nodes[0]?.target, v.nodes[0]?.failureSummary]),
      path,
    ).toEqual([]);
  }
});

test("Darstellung per Tastatur ändern, beim Sprachwechsel behalten und zurücksetzen", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "no-preference" });
  await page.goto("/?service=100036813&area=10577");
  const open = page.getByRole("button", { name: "Barrierefreiheit" });
  const dialog = page.getByRole("dialog");
  await open.press("Enter");
  await expect(dialog.getByRole("button", { name: "Schließen" })).toBeFocused();
  await dialog.getByLabel("100 %").press("ArrowRight");
  await expect(page.locator("html")).toHaveAttribute("data-scale", "125");
  for (const name of [
    "Kontrast erhöhen",
    "Dunkelmodus",
    "Links unterstreichen",
    "Bewegungen reduzieren",
  ])
    await dialog.getByLabel(name).press("Space");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("html")).toHaveClass(/reduce-motion/);
  await expect(page.locator(".brand")).toHaveCSS("text-decoration-line", "underline");
  const report = await new AxeBuilder({ page })
    .include("dialog[open]")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(report.violations.map((v) => [v.id, v.nodes[0]?.failureSummary])).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(open).toBeFocused();
  await page.getByRole("link", { name: "English" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await page.reload();
  await page.getByRole("button", { name: "Accessibility" }).click();
  await expect(dialog.getByLabel("125 %")).toBeChecked();
  await expect(dialog.getByLabel("Increase contrast")).toBeChecked();
  await dialog.getByRole("button", { name: "Restore defaults" }).click();
  await expect(dialog.getByLabel("100 %")).toBeChecked();
  await expect(dialog.locator("input[type=checkbox]:checked")).toHaveCount(0);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page).toHaveURL(/area=10577/);
});
test("Schmale Ansicht mit großer Schrift und ohne Browserspeicher", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.addInitScript(() =>
    Object.defineProperty(window, "sessionStorage", {
      get() {
        throw new Error("blocked");
      },
    }),
  );
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator(".theme-toggle")).toBeHidden();
  await page.getByRole("button", { name: "Barrierefreiheit" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByLabel("Bewegungen reduzieren")).toBeChecked();
  await dialog.getByLabel("Dunkelmodus").uncheck();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await dialog.getByLabel("150 %").check();
  await expect(page.locator("html")).toHaveAttribute("data-scale", "150");
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.keyboard.press("Escape");
  const width = await page.evaluate(() => {
    const root = document.documentElement;
    window.scrollTo({ left: root.scrollWidth, behavior: "instant" });
    return { content: root.scrollWidth, available: root.clientWidth, offset: window.scrollX };
  });
  expect(width.content).toBeLessThanOrEqual(width.available);
  expect(width.offset).toBe(0);
});

test("Kopfzeile hebt Links beim Überfahren ohne Verschiebung hervor", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "Mauszeiger am Desktop");
  await page.goto("/?page=az");
  await page.evaluate(() => document.fonts.ready);
  const header = page.locator("header");
  const active = header.locator("nav .active");
  const marker = await active.evaluate((node) => getComputedStyle(node).boxShadow);
  expect(marker).not.toBe("none");
  for (const link of [
    header.locator(".brand"),
    header.getByRole("link", { name: "Hilfe", exact: true }),
    active,
  ]) {
    const before = await link.boundingBox();
    await link.hover();
    await expect(link).toHaveCSS("text-decoration-line", "none");
    await expect(link).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    expect(await link.boundingBox()).toEqual(before);
    await expect(active).toHaveCSS("box-shadow", marker);
  }
});
