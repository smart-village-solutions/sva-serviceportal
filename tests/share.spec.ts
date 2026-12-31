import { expect, type Page, test } from "@playwright/test";

async function installClipboard(page: Page) {
  await page.addInitScript(() => {
    let value = "";
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (s: string) => {
          value = s;
        },
        readText: async () => value,
      },
    });
  });
}
test("Suchtext bleibt im ersten Tab und fehlt in Direktlink und neuer Sitzung", async ({
  page,
  browser,
}) => {
  const marker = "probe-share-74e9";
  const error = "probe-share-error";
  const requests: string[] = [];
  const leaks: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("probe-share-")) leaks.push("URL");
    if (r.postData()?.includes("probe-share-")) requests.push(r.method());
  });
  page.on("console", (m) => {
    if (m.text().includes("probe-share-")) leaks.push("Konsole");
  });

  await installClipboard(page);
  await page.goto("/?area=10577");
  const input = page.getByLabel("Ihr Anliegen");
  await input.fill(error);
  await input.press("Enter");
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(input).toHaveValue(error);
  await input.fill(marker);
  await input.press("Enter");
  await expect(page.getByText(/1 Treffer für/)).toBeVisible();
  const results = page.url();
  await page.getByRole("link", { name: /Wohngeld erstmalig/ }).click();
  await page.getByRole("button", { name: "Direktlink kopieren" }).click();
  await expect(page.getByText("Link kopiert")).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toBe(
    new URL(
      "/de/orte/10577-rathenow/leistungen/101688305-wohngeld-erstmalig-oder-neu-beantragen/",
      page.url(),
    ).href,
  );
  await page.goBack();
  await expect(page).toHaveURL(results);
  await expect(input).toHaveValue(marker);
  await expect(page.getByRole("link", { name: /Wohngeld erstmalig/ })).toBeVisible();
  expect(requests.slice(0, 2)).toEqual(["POST", "POST"]);
  expect(requests.every((m) => m === "POST")).toBe(true);
  expect(leaks).toEqual([]);
  const fresh = await browser.newContext();
  try {
    const other = await fresh.newPage();
    await other.goto(copied);
    await expect(other.getByRole("heading", { level: 1 })).toContainText("Wohngeld");
    await expect(other.getByText(/Sachgebiet 50.1/)).toBeVisible();
    expect(await other.content()).not.toContain(marker);
    await expect(other.getByRole("link", { name: "Neue Suche" })).toBeVisible();
    await other.goto(copied.replace("10577", "999999"));
    await expect(other.getByRole("alert")).toBeVisible();
    await expect(other.getByRole("combobox")).toHaveValue("");
    await expect(other.locator(".application")).toHaveCount(0);
  } finally {
    await fresh.close();
  }
});

test("Leere Treffer nach Korrektur im gewählten Gebiet", async ({ page }) => {
  await page.goto("/?area=10688");
  const field = page.getByLabel("Ihr Anliegen");
  await field.fill("keine-testleistung");
  await field.press("Enter");
  await expect(page.getByText(/0 Treffer für/)).toBeVisible();
  await expect(
    page.getByRole("main").getByRole("link", { name: /Leistungen von A-Z/ }),
  ).toBeVisible();
  await field.fill("Wohngeld");
  await field.press("Enter");
  await expect(page.getByRole("link", { name: /Wohngeld erstmalig/ })).toBeVisible();
  await expect(page).toHaveURL(/area=10688/);
  await expect(page.locator(".region")).toContainText("Falkensee");
});
