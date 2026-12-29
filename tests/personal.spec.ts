import { expect, test } from "@playwright/test";
import type { Profile } from "../apps/portal/src/preferences";

const base = "http://127.0.0.1:4195";
test("Gäste sehen den Nutzen auf der Startseite und direkt bei einer Leistung", async ({
  page,
}) => {
  await page.route("**/auth/profile", (r) => r.fulfill({ status: 204 }));
  await page.goto(`${base}/de/`);
  await expect(page.locator(".benefits")).toContainText("Leistungen und Behörden");
  await expect(page.locator(".benefits")).toContainText("Registrieren");
  await page.goto(`${base}/?service=101688305&area=10577`);
  await page.getByRole("button", { name: "Leistung merken" }).click();
  await expect(page.locator(".personal-hint")).toContainText("allen Geräten");
  await expect(page.getByRole("button", { name: "Direktlink kopieren" })).toBeVisible();
});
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
  await page.goto(`${base}/?service=101688305&area=10577`);
  await page.getByRole("button", { name: "Leistung merken" }).click();
  await expect(page.getByRole("button", { name: "Nicht mehr merken" })).toBeVisible();
  await page.goto(`${base}/?page=behoerden&area=10577`);
  await page.locator(".office-list a").first().click();
  await page.getByRole("button", { name: "Behörde merken" }).click();
  await expect(page.getByRole("button", { name: "Nicht mehr merken" })).toBeVisible();
  await page.locator(".account > button").click();
  const panel = page.locator(".personal-dialog");
  await expect(panel.locator("li")).toHaveCount(2);
  await panel.getByLabel("Bevorzugte Gemeinde").selectOption("10688");
  await expect(panel.locator("select").first()).toHaveValue("10688");
  await panel.getByLabel("Sprache beim Start").selectOption("en");
  await expect(panel.locator("select").last()).toHaveValue("en");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Barrierefreiheit", exact: true }).click();
  await page.getByRole("radio", { name: "125 %" }).check();
  await page.getByRole("button", { name: "Anzeige im Konto speichern" }).click();
  await expect.poll(() => profile.display?.size).toBe("125");
  await page.goto(`${base}/de/orte/10577-rathenow/leistungen/101688305/`);
  await expect(page.locator(".account > button")).toBeVisible();
  await expect(page).toHaveURL(/de\/orte\/10577/);
  await page.goto(`${base}/de/`);
  await expect(page).toHaveURL(/en\/orte\/10688/);
  await expect(page.locator("html")).toHaveAttribute("data-scale", "125");
  await page.locator(".account > button").click();
  await expect(panel.locator("li a").first()).toHaveAttribute("href", /10688.*101688305/);
  await expect(panel.locator("li a").last()).toHaveAttribute("href", /10577.*behoerden/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await panel.getByRole("button", { name: "Delete bookmarks and preferences" }).click();
  await panel.getByRole("button", { name: "Delete now" }).click();
  await expect(panel.locator("li")).toHaveCount(0);
  expect(profile).toEqual({ items: [] });
});
