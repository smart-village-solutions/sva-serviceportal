import { type BrowserContext, expect, test } from "@playwright/test";
import { chooseLocation } from "./location";

const portal = "http://127.0.0.1:4194";
const provider = "https://serviceportal.gemeinsamonline.de";
const cases = [
  ["Rathenow", "10577", "Sachgebiet 50.1"],
  ["Falkensee", "10688", "144 Wohnen"],
] as const;
test.use({ serviceWorkers: "block" });

async function captureHandover(context: BrowserContext) {
  const requests: { url: string; method: string; clean: boolean }[] = [];
  await context.route("**/*", async (route) => {
    const req = route.request();
    if (new URL(req.url()).origin === portal) return route.continue();
    if (!req.isNavigationRequest() || new URL(req.url()).origin !== provider) return route.abort();
    const headers = await req.allHeaders();
    requests.push({
      url: req.url(),
      method: req.method(),
      clean:
        !headers.referer &&
        !headers["x-api-key"] &&
        !headers.authorization &&
        !req.postData() &&
        !JSON.stringify(headers).includes("synthetic-http-test"),
    });
    await route.fulfill({
      status: 200,
      contentType: "text/html",
      body: "<h1>Kontrolliertes Testziel</h1>",
    });
  });

  return requests;
}
for (const [city, area, office] of cases) {
  test(`Externe Übergabe aus der Wohngeldsuche in ${city}`, async ({ page, context }) => {
    const requests = await captureHandover(context);
    await page.goto(portal);
    await page.getByLabel("Ihr Anliegen").fill("Wohngeld");
    await page.getByLabel("Ihr Anliegen").press("Enter");
    await expect(page.getByText(/1 Treffer für/)).toBeVisible();
    await page.getByRole("link", { name: /Wohngeld erstmalig/ }).click();
    await expect(page.getByRole("heading", { name: "Zuständige Stelle" })).toBeVisible();
    await expect(page.locator(".application a")).toHaveCount(0);
    await chooseLocation(page, city);
    await expect(page).toHaveURL(new RegExp(`area=${area}`));
    await expect(page.getByText(office, { exact: false })).toBeVisible();
    await expect(page.locator(".application a")).toHaveCount(city === "Rathenow" ? 3 : 2);
    if (city === "Rathenow") {
      await expect(page.locator('a[href*="test-target"]')).toHaveCount(1);
    }
    const original = page.url();
    expect(original).toContain("ref=");
    expect(requests).toHaveLength(0);
    for (const [purpose, code] of [
      ["Mietzuschuss", "WOGEMIZUEA"],
      ["Lastenzuschuss", "WOGELAZUEA"],
    ] as const) {
      const link = page.getByRole("link", { name: new RegExp(`${purpose}.*Neuer Tab`) });
      const expected = `${provider}/Onlinedienste/Service/Entry/${code}`;
      await expect(link).toHaveAttribute("href", expected);
      await expect(page.locator(".application small")).toHaveCount(0);
      await expect(link).toHaveAccessibleDescription(
        /Externer Dienst · serviceportal\.gemeinsamonline\.de/,
      );
      await expect(link).toHaveAttribute("referrerpolicy", "no-referrer");
      const popup = page.waitForEvent("popup");
      await link.click();
      const tab = await popup;
      await expect(tab.getByRole("heading")).toHaveText("Kontrolliertes Testziel");
      expect(await tab.evaluate(() => [document.referrer, window.opener === null])).toEqual([
        "",
        true,
      ]);
      expect(requests.at(-1)).toEqual({ url: expected, method: "GET", clean: true });
      await tab.close();
      await expect(page).toHaveURL(original);
      await expect(page.getByText(office, { exact: false })).toBeVisible();
    }
    expect(requests).toHaveLength(2);
  });
}
