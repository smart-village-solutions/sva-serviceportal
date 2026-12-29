import { expect, test } from "@playwright/test";

test("Keine überlappenden Navigationsziele bei großer Schrift", async ({ page }) => {
  await page.goto("/?page=az&area=10577");
  await page.evaluate(() => document.fonts.ready);
  for (const width of [320, 375, 768, 1136]) {
    await page.setViewportSize({ width, height: 800 });
    for (const scale of [125, 150, 200]) {
      const problems = await page.evaluate((size) => {
        const root = document.documentElement;
        root.dataset.scale = String(Math.min(size, 150));
        root.style.fontSize = `${size}%`;
        const links = Array.from(document.querySelectorAll("header nav a"));
        const errors = links
          .slice(1)
          .filter((link, i) => {
            const a = links[i]?.getBoundingClientRect();
            const b = link.getBoundingClientRect();
            return a && a.bottom > b.top && a.right > b.left + 0.1;
          })
          .map((link) => link.textContent);
        if (root.scrollWidth > innerWidth) errors.push("Seitenüberlauf");
        return errors;
      }, scale);
      expect(problems, `${width}px, Schrift ${scale}%`).toEqual([]);
    }
  }
});

test("Lange Leistungsnamen und Kontaktangaben bleiben bei 320 Pixeln lesbar", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto("/?area=10577&service=100036813");
  await page.evaluate(() => document.fonts.ready);
  const fields = page.locator("main h1, .office h3, .contact-list dd a, #formulare a");
  expect(await fields.count()).toBeGreaterThan(3);
  const outside = await fields.evaluateAll((nodes) => {
    document.documentElement.dataset.scale = "150";
    for (const node of nodes) node.append("A".repeat(116));
    return nodes
      .filter((node) => {
        const rect = node.getBoundingClientRect();
        return (
          rect.left < 0 ||
          rect.right > document.documentElement.clientWidth ||
          node.scrollWidth > node.clientWidth + 1
        );
      })
      .map((node) => node.tagName);
  });
  expect(outside).toEqual([]);
  const width = await page.evaluate(() => {
    const root = document.documentElement;
    window.scrollTo({ left: root.scrollWidth, behavior: "instant" });
    return { content: root.scrollWidth, available: root.clientWidth, offset: window.scrollX };
  });
  expect(width.content).toBeLessThanOrEqual(width.available);
  expect(width.offset).toBe(0);
});
