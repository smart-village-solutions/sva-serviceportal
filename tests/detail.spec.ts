import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import { chooseLocation } from "./location";

const service = "/?service=101688305";
async function openContents(page: Page) {
  const button = page.locator('.contents button[aria-expanded="false"]');
  await button.waitFor({ state: "attached" });
  if (await button.isVisible()) await button.click();
}

async function checkOffice(page: Page) {
  await expect(page).toHaveURL(/area=10688/);
  await expect(page.getByText(/144 Wohnen/)).toBeVisible();
  await expect(page.getByText(/Beispiel für Falkensee/)).toBeVisible();
  await expect(page.locator("main")).not.toContainText("Sachgebiet 50.1");
  await expect(page.getByRole("heading", { name: "Onlinedienste", exact: true })).toBeVisible();
  await expect(page.locator(".application a span[lang=de]")).toHaveText([
    "Wohngeld Mietzuschuss Erstantrag",
    "Wohngeld Lastenzuschuss Erstantrag",
  ]);
  for (const link of await page.locator(".application a").all())
    await expect(link).toHaveAttribute("href", /area=10688$/);
  const info = page.locator("#stelle");
  await expect(info.getByText(/kontakt@falkensee.example/)).toBeVisible();
  await expect(info.getByText(/Montag 9 bis 12 Uhr/)).toBeVisible();
  await expect(info.locator("figcaption")).toContainText("Falkensee");
  await expect(info).not.toContainText("kontakt@rathenow.example");
}
test("Kreis bleibt allgemein, Teilfehler und fehlende Zuordnung sind unterscheidbar", async ({
  page,
}) => {
  await page.goto(service);
  await expect(page.getByRole("heading", { name: "Beschreibung" })).toBeVisible();
  await expect(page.locator(".application")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Onlinedienste", exact: true })).toHaveCount(0);
  await expect(page.locator("#stelle .official")).toHaveCount(0);
  await expect(page.getByRole("listitem")).toHaveCount(2);
  if (await page.locator(".office-jump").isVisible()) {
    await page.locator(".office-jump").click();
    await expect(page.locator("#stelle")).toBeFocused();
  }
  await page.goto(`${service}&area=10640`);
  await expect(page.getByRole("alert")).toContainText("nicht geladen");
  await expect(page.getByRole("heading", { name: "Beschreibung" })).toBeVisible();
  await page.goto(`${service}&area=10603`);
  await expect(page.getByText(/keine Zuordnung/)).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
});
test("Späte Antwort überschreibt den letzten Ort auch nach Neuladen nicht", async ({ page }) => {
  await page.goto(service);
  const gate = signal();
  const received = signal();
  const delivered = signal();
  await page.route("**/*", async (route) => {
    if (!route.request().postData()?.includes("10577")) return route.continue();
    const response = await route.fetch();
    received.resolve();
    await gate.promise;
    await route.fulfill({ response });
    delivered.resolve();
  });
  await chooseLocation(page, "Rathenow");
  await received.promise;
  await page.locator("button.place").click();
  await page.getByRole("dialog").getByRole("button", { name: "Falkensee", exact: true }).click();
  await checkOffice(page);
  gate.resolve();
  await delivered.promise;
  await checkOffice(page);
  await page.reload();
  await checkOffice(page);
});
test("Direktlink und lokales Antragsziel enthalten keinen Suchkontext", async ({
  page,
  context,
}) => {
  await context.addInitScript(() => {
    let value = "";
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text: string) => {
          value = text;
        },
        readText: async () => value,
      },
    });
  });
  await page.goto(`${service}&area=10688&ref=11111111-1111-4111-8111-111111111111`);
  await checkOffice(page);
  await page.getByRole("button", { name: "Direktlink kopieren" }).click();
  await expect(page.getByText("Link kopiert")).toBeVisible();
  await expect(page.locator("#stelle").getByRole("combobox")).toHaveCount(0);
  await expect(
    page.locator(".service-heading").getByRole("button", { name: "Direktlink kopieren" }),
  ).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toBe(
    new URL(
      "/de/orte/10688-falkensee/leistungen/101688305-wohngeld-erstmalig-oder-neu-beantragen/",
      page.url(),
    ).href,
  );
  const link = page.getByRole("link", { name: /Mietzuschuss.*Neuer Tab/ });
  const opened = page.waitForEvent("popup");
  await link.click();
  const target = await opened;
  await expect(target.getByRole("heading")).toContainText("Mietzuschuss");
  expect(new URL(target.url()).search).toBe("?art=miete&area=10688");
  expect(await target.evaluate(() => document.referrer)).toBe("");
  await target.close();
  const scan = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(scan.violations.map((v) => v.id)).toEqual([]);
});

function signal() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

test("SP-007 · Inhaltsverzeichnis und Abschnitt verwenden dasselbe Symbol", async ({ page }) => {
  await page.goto(`${service}&area=10577`);
  await openContents(page);
  const nav = page.getByRole("navigation", { name: "Auf dieser Seite" });
  const link = nav.getByRole("link", { name: "Voraussetzungen" });
  const heading = page.getByRole("heading", { name: "Voraussetzungen" });
  await expect(link.locator('svg[aria-hidden="true"]')).toHaveClass(/lucide-clipboard-check/);
  await expect(heading.locator('svg[aria-hidden="true"]')).toHaveClass(/lucide-clipboard-check/);
  await expect(page.locator(".office-map .lucide-map-pin")).toBeVisible();
  await expect(
    page.locator(
      '.service-layout :is(h2,h3,h4):not(.office > h3):not(:has(svg[aria-hidden="true"]))',
    ),
  ).toHaveCount(0);
  await expect(nav.locator('a:not(:has(svg[aria-hidden="true"]))')).toHaveCount(0);
  await link.focus();
  await page.keyboard.press("Enter");
  await expect(heading).toBeFocused();
  await expect(heading).toBeInViewport();
  await page.setViewportSize({ width: 320, height: 780 });
  await page.evaluate(() => {
    document.documentElement.dataset.scale = "150";
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("SP-007 · Listen, Quellen und reine Webverweise erhalten", async ({ page }) => {
  await page.goto("/?service=99006&area=10577");
  const section = page.locator(".service-section");
  await expect(section.locator(":scope > ul > li")).toHaveCount(2);
  await expect(section.locator("ul > li > ol > li")).toHaveText("Detail");
  await expect(section.locator("ul > li").first()).toContainText("Zusatz");
  await expect(page.locator(".contents a")).toHaveText([
    "Kontakt vor Ort",
    "Kurztext",
    "Zugehörige Leistungen",
  ]);
  await openContents(page);
  await page.locator('.contents a[href="#related-heading"]').click();
  await expect(page.locator(".service-section ~ section #related-heading")).toBeInViewport();
  await expect(
    page.getByRole("region", { name: "Zugehörige Leistungen" }).getByRole("link"),
  ).toHaveText("Wohngeld erstmalig oder neu beantragen");
  await expect(page.locator(".service-meta dt")).toHaveText([
    "Urheber",
    "Freigabe durch",
    "Freigabe am",
  ]);
  await expect(page.getByRole("link", { name: /Original/ })).toHaveAttribute(
    "href",
    "https://example.org/quellen",
  );
  await expect(page.locator(".office-link")).toHaveCount(1);
  await expect(page.getByRole("link", { name: /Liste der Stellen/ })).toHaveAttribute(
    "href",
    "https://example.org/liste",
  );
  await expect(page.locator(".office-contact")).toContainText("Dienstag");
  await expect(page.locator(".service-meta")).not.toContainText("99006");
});

test("Onlinedienste stehen vor der Stelle und sind stärker als der gewählte Ort hervorgehoben", async ({
  page,
}) => {
  await page.goto(`${service}&area=10688`);
  const place = page.locator(".region .place");
  const links = page.locator(".application a");
  await expect(links).toHaveCount(2);
  for (const link of await links.all()) {
    await expect(place).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(link).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(link).toHaveCSS("min-height", "44px");
    expect(
      await link.evaluate(
        (node) =>
          node.getBoundingClientRect().bottom <=
          (document.querySelector("#stelle")?.getBoundingClientRect().top ?? 0),
      ),
    ).toBe(true);
  }
});

test("Fehlende Beschreibung wird von einer Störung unterschieden", async ({ page }) => {
  for (const lang of ["de", "en"]) {
    await page.goto(`/?area=10577&service=99007&lang=${lang}`);
    await expect(page.locator("main h1")).toHaveText("Beispiel ohne Beschreibung");
    await expect(page.locator("#related-heading")).toHaveCount(0);
    await expect(page.locator("main")).toContainText(
      lang === "en" ? "no description" : "keine Beschreibung",
    );
    await expect(page.locator("main [role=alert]")).toHaveCount(0);
    await expect(page.locator('a[href="#formulare"]')).toHaveCount(0);
    await expect(page.locator("#stelle a").first()).toBeVisible();
  }
});

test("Zugehörige Leistungen behalten Ort und Sprache", async ({ page }) => {
  for (const lang of ["de", "en"]) {
    await page.goto(`/${lang}/orte/10577-rathenow/leistungen/99008/`);
    const group = page.getByRole("region", {
      name: lang === "en" ? "Related services" : "Zugehörige Leistungen",
    });
    await expect(page.locator(".contents a").first()).toHaveAttribute("href", "#related-heading");
    await expect(page.locator('section[aria-labelledby="related-heading"] ~ #stelle')).toHaveCount(
      1,
    );
    const links = group.getByRole("link");
    await expect(links).toHaveText(["Wohngeld erstmalig oder neu beantragen", "Verzeichnis"]);
    await links.first().click();
    await expect(page).toHaveURL(new RegExp(`/${lang}/orte/10577-rathenow/leistungen/101688305-`));
    await expect(page.locator("#stelle")).toContainText("Sachgebiet 50.1");
    await expect(page.locator("#related-heading")).toHaveCount(0);
  }
});
