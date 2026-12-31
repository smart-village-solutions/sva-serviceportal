import { expect, type Page, test } from "@playwright/test";
import type { Profile } from "../apps/portal/src/preferences";
import { chooseLocation } from "./location";

const base = "http://127.0.0.1:4195";
test("Gäste sehen den Nutzen auf der Startseite und direkt bei einer Leistung", async ({
  page,
}) => {
  await page.route("**/auth/profile", (r) => r.fulfill({ status: 204 }));
  await page.goto(`${base}/de/`);
  await expect(page.locator(".benefits")).toContainText("Leistungen und Behörden");
  await expect(page.locator(".benefits")).toContainText("Registrieren");
  const login = page.locator(".header-tools").getByRole("button", { name: /Anmelden/ });
  await expect(login).toHaveText("");
  await expect(login.locator("svg")).toBeVisible();
  await page.goto(`${base}/?service=101688305&area=10577`);
  await page.getByRole("button", { name: "Leistung merken" }).click();
  await expect(page.locator(".personal-hint")).toContainText("allen Geräten");
  await expect(page.getByRole("button", { name: "Direktlink kopieren" })).toBeVisible();
  await page.goto(`${base}/de/konto/`);
  await expect(page.locator("main form[action='/auth/login']")).toBeVisible();
  await expect(page.locator(".personal-body")).toHaveCount(0);
});

async function bookmarkService(page: Page) {
  await page.goto(`${base}/?service=101688305&area=10577`);
  await page.getByRole("button", { name: "Leistung merken" }).click();
  await expect(page.getByRole("button", { name: "Gemerkt", pressed: true })).toBeVisible();
  const account = page.locator(".header-tools").getByRole("link", { name: "Persönlicher Bereich" });
  await expect(account).toBeVisible();
  await expect(account).toHaveText("");
  await expect(account.locator("svg")).toBeVisible();
  await expect(page.locator(".mast")).not.toContainText("Mein Havelland");
  await expect(page.locator(".region .account")).toHaveCount(0);
  await expect(page.locator(".place")).toContainText("Rathenow");
  await expect(page.locator(".service-actions .remember button")).toHaveAccessibleDescription(
    "Aus der Merkliste entfernen",
  );
  await page.screenshot({ path: test.info().outputPath("actions.png") });
  const viewport = page.viewportSize();
  if (viewport) {
    await page.setViewportSize({ width: 320, height: 640 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.setViewportSize(viewport);
  }
  await page.getByRole("button", { name: "Gemerkt" }).press("Enter");
  await expect(page.getByRole("button", { name: "Leistung merken", pressed: false })).toBeVisible();
  await page.getByRole("button", { name: "Leistung merken" }).click();
  await expect(page.getByRole("button", { name: "Gemerkt", pressed: true })).toBeVisible();

  return account;
}
test("Merkliste, Gemeinde und Anzeige bleiben nach dem nächsten Einstieg erhalten", async ({
  page,
}) => {
  let profile: Profile = { items: [] };
  await page.route("**/auth/profile", async (route) => {
    const req = route.request();
    if (req.method() === "POST") {
      expect(req.headers()["x-portal-profile"]).toBe("fixture");
      profile = req.postDataJSON().profile;
    }
    await route.fulfill({ json: { profile, version: "", binding: "fixture", remaining: 100000 } });
  });

  const account = await bookmarkService(page);
  await page.goto(`${base}/?page=behoerden&area=10577`);
  await page.locator(".office-list a").first().click();
  await page.getByRole("button", { name: "Behörde merken" }).click();
  await expect(page.getByRole("button", { name: "Gemerkt", pressed: true })).toBeVisible();
  await account.click();
  await expect(page).toHaveURL(/\/de\/orte\/10577-rathenow\/konto\/$/);
  await expect(page.getByRole("heading", { level: 1, name: "Mein Havelland" })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.goBack();
  await expect(page.locator(".office h3")).toBeVisible();
  await page.goForward();
  await page.reload();
  const panel = page.locator(".personal-page");
  await expect(panel.locator("li")).toHaveCount(2);
  await page.screenshot({
    path: test.info().outputPath("account.png"),
    fullPage: true,
    scale: "css",
  });
  await panel.getByLabel("Bevorzugte Gemeinde").selectOption("10688");
  await expect(panel.locator("select").first()).toHaveValue("10688");
  await panel.getByLabel("Sprache beim Start").selectOption("en");
  await expect(panel.locator("select").last()).toHaveValue("en");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await page.getByRole("button", { name: "Barrierefreiheit", exact: true }).click();
  await page.getByRole("radio", { name: "125 %" }).check();
  await page.getByRole("button", { name: "Anzeige im Konto speichern" }).click();
  await expect.poll(() => profile.display?.size).toBe("125");
  await page.goto(`${base}/de/orte/10577-rathenow/leistungen/101688305/`);
  await expect(account).toBeVisible();
  await expect(page).toHaveURL(/de\/orte\/10577/);
  await page.goto(`${base}/de/`);
  await expect(page).toHaveURL(/en\/orte\/10688/);
  await expect(page.locator("html")).toHaveAttribute("data-scale", "125");
  await page.locator(".header-tools").getByRole("link", { name: "Personal account" }).click();
  await expect(panel.locator("li a").first()).toHaveAttribute("href", /10688.*101688305/);
  await expect(panel.locator("li a").last()).toHaveAttribute("href", /10577.*behoerden/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await panel.getByRole("button", { name: "Delete bookmarks and preferences" }).click();
  await panel.getByRole("button", { name: "Delete now" }).click();
  await expect(panel.locator("li")).toHaveCount(0);
  expect(profile).toEqual({ items: [] });
});

test("Nach Loginabbruch und bei Profilausfall bleiben Suche und Ortswechsel nutzbar", async ({
  page,
}) => {
  await page.route("**/auth/profile", (route) => route.fulfill({ status: 503 }));
  await page.goto(`${base}/de/orte/10577-rathenow/#login-error`);
  await expect(page.getByText(/ohne Anmeldung weitersuchen/)).toBeVisible();
  const field = page.getByLabel("Ihr Anliegen");
  await field.fill("Wohngeld");
  await field.press("Enter");
  await page
    .getByRole("link", { name: /Wohngeld erstmalig/ })
    .first()
    .click();
  await expect(page.locator("#stelle")).toContainText("Sachgebiet 50.1");
  await chooseLocation(page, "Falkensee");
  await expect(page.locator("#stelle")).toContainText("144 Wohnen");
  await expect(page.locator("#stelle")).not.toContainText("Sachgebiet 50.1");
});
