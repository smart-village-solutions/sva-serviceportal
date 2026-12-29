import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("Alle 26 Gemeindeeinstiege übernehmen Ort und Gebietskennung per Tastatur", async ({
  page,
}) => {
  test.setTimeout(60000);
  const seen = new Set<string>();
  for (let i = 0; i < 26; i++) {
    await page.goto("/?page=karte");
    const towns = page.locator(".town-list a");
    await expect(towns).toHaveCount(26);
    const town = towns.nth(i);
    const name = (await town.innerText()).replace(/^\d+\s*/, "");
    const id = new URL((await town.getAttribute("href")) ?? "", page.url()).searchParams.get(
      "area",
    );
    expect(id).toMatch(/^\d+$/);
    expect(name).not.toBe("");
    await town.press("Enter");
    await expect(page.locator(".region")).toContainText(name);
    await expect(page).toHaveURL((url) => url.searchParams.get("area") === id);
    seen.add(String(id));
  }
  expect(seen.size).toBe(26);
});

test("Ortsbezogene Leistung, Behörde und englische Hilfe mit vergrößerter Schrift", async ({
  page,
}) => {
  for (const path of [
    "/?area=10688&service=101688305",
    "/?area=10688&page=behoerden&office=7100",
    "/en/orte/10688-falkensee/hilfe/",
  ]) {
    await page.goto(path);
    await expect(page.locator(".region")).toContainText("Falkensee");
    await expect(page.locator("main h1")).toHaveCount(1);
    await page.evaluate(() => document.documentElement.setAttribute("data-scale", "150"));
    await page.evaluate(() => document.fonts.ready.then(() => true));
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      path,
    ).toBe(true);
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(violations.map((v) => [path, v.id, v.nodes[0]?.target])).toEqual([]);
  }
});
