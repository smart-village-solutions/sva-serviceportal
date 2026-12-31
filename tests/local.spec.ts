import { expect, test } from "@playwright/test";
import { chooseLocation } from "./location";

test("E2E-03 · Gewerbe außerhalb des gewählten Orts", async ({ page }) => {
  await page.goto("/?service=100036813");
  await chooseLocation(page, "Gemeinde Rhinow");
  await expect(page).toHaveURL(/area=10603/);
  await expect(page.locator("#stelle")).toContainText("Rathenow · Ordnung und Gewerbe");
  await expect(page.locator("#stelle figcaption")).toContainText("Rathenow");
  const office = page.locator("#stelle");
  expect(await office.locator(".office-hours").textContent()).toBe(
    "Beispiel · Montag 9 bis 12 Uhr\nDienstag geschlossen",
  );
  const contacts = office.locator("dl.contact-list");
  await expect(contacts.locator("dt")).toHaveText(["Telefon", "E-Mail"]);
  await expect(contacts.locator("dt svg")).toHaveCount(2);
  const columns = await contacts
    .locator("dd")
    .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().left));
  expect(columns).toHaveLength(2);
  expect(columns[0]).toBe(columns[1]);
  const mail = office.getByRole("link", { name: "kontakt@rathenow.example" });
  await expect(mail).toHaveAttribute("href", "mailto:kontakt@rathenow.example");
  await expect(mail).not.toHaveAttribute("target", "_blank");
  await expect(office.getByRole("link", { name: "+49 0000 123-45" })).toHaveAttribute(
    "href",
    "tel:+49000012345",
  );
  const map = office.getByRole("link", { name: /Google Maps/ });
  await expect(map).toHaveAttribute(
    "href",
    "https://www.google.com/maps/search/?api=1&query=Beispielstra%C3%9Fe%201%2C%20Rathenow",
  );
  await expect(map).toHaveAttribute("referrerpolicy", "no-referrer");
  await expect(map.getByText(/Google Maps/)).toHaveCSS("clip-path", "inset(50%)");
  await page.mouse.move(0, 0);
  for (const link of [map, mail]) await expect(link).toHaveCSS("text-decoration-line", "none");
  await office.getByRole("link", { name: "+49 0000 123-45" }).press("Tab");
  await expect(mail).toBeFocused();
  await expect(mail).toHaveCSS("text-decoration-line", "underline");
  await expect(page.locator(".region")).toContainText("Rhinow");
});
test("E2E-04 · örtliche Kosten und gleichwertige Stellen", async ({ page }) => {
  await page.goto("/?service=108306159");
  await chooseLocation(page, "Brieselang");
  await expect(page).toHaveURL(/area=10651/);
  await expect(page.getByText("Beispielgebühr in Brieselang")).toBeVisible();
  await expect(page.getByText(/Für Container/)).toBeVisible();
  await expect(page.locator("#stelle > .office > h3")).toHaveCount(2);
  await expect(page.locator("#stelle")).toContainText("Landesstraßen");
  await expect(page.locator("#stelle")).toContainText("Gemeindestraßen");
  await chooseLocation(page, "Gesamtes Havelland");
  await expect(page).toHaveURL(/area=10547/);
  await expect(page.locator(".service-body")).not.toContainText("Brieselang");
  await expect(page.locator("#stelle > .office > h3")).toHaveCount(0);
});
test("E2E-05 · allgemeine Hilfe und Dienst ohne Stellenzuordnung", async ({ page }) => {
  await page.goto("/?area=10678&service=109331308");
  await expect(page.locator("#stelle")).toContainText("keine Zuordnung");
  await expect(page.getByText("Allgemeine Hilfe")).toBeVisible();
  const target = page.waitForEvent("popup");
  await page.getByText(/Website der Verwaltung/).click();
  const popup = await target;
  await expect(popup.locator("h1")).toContainText("Allgemeine Hilfe");
  await popup.close();
  await page.goto("/?area=10640&service=100036813");
  await expect(page.locator("#stelle")).toContainText("keine Zuordnung");
  await expect(page.getByText("Allgemeine Hilfe")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Behörden vor Ort" })).toHaveAttribute(
    "href",
    /area=10640/,
  );
  await expect(page.locator(".application a")).toHaveAttribute("href", /art=gewerbe/);
});
test("E2E-06 · nach Timeout nur Stellen nachladen, Wartezeit einhalten", async ({ page }, info) => {
  const area = info.project.name === "Mobil" ? "10578" : "10608";
  await page.goto(`/?service=101688305&area=${area}`);
  await expect(page.getByRole("alert")).toContainText("Stelle");
  await expect(page.locator(".application")).toHaveCount(2);
  await expect(page.locator(".office-jump")).toHaveText("Kontakt und Hilfe");
  await page.getByText("Erneut versuchen").click();
  await expect(page.locator(".office-jump")).toHaveText("Kontakt vor Ort");
  await expect(page.locator("#stelle > .office > h3")).toHaveText(/Teststelle/);
  await expect(page.getByRole("alert")).toHaveCount(0);
  await page.goto(`/?page=suche&area=${area}`);
  const q = `test-recover-${area}`;
  await page.getByLabel("Ihr Anliegen").fill(q);
  await page.getByLabel("Ihr Anliegen").press("Enter");
  const retry = page.getByRole("button", { name: /Erneut versuchen/ });
  await expect(retry).toBeDisabled();
  await retry.click();
  await expect(page.getByLabel("Ihr Anliegen")).toHaveValue(q);
  await expect(page.locator(".row")).toHaveCount(1);
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(page).toHaveURL(new RegExp(`area=${area}`));
});
test("E2E-11 · Gemeinde und Amt, Kontakt ohne Formular", async ({ page }) => {
  await page.goto("/?service=108551125");
  await page.locator("button.place").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("searchbox").fill("Nennhausen");
  await dialog.getByRole("searchbox").press("Enter");
  await expect(dialog.getByRole("button", { name: /Amt · Havelland/ })).toBeVisible();
  await dialog.getByRole("button", { name: /Gemeinde · Nennhausen/ }).click();
  await expect(page.locator("#stelle > .office > h3")).toHaveText("Amt Nennhausen");
  await expect(page.getByText(/kontakt@nennhausen.example/)).toBeVisible();
  await expect(page.locator('.contents a[href="#formulare"]')).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Formulare" })).toHaveCount(0);
});
test("E2E-13 · Hauptformular und Beiblatt getrennt öffnen", async ({ page }) => {
  await page.goto("/?service=100036813&area=10577");
  await expect(page.getByRole("link", { name: /Beiblatt/ })).toBeVisible();
  await expect(page.locator("#formulare ~ #stelle")).toHaveCount(1);
  await expect(page.locator(".contents a").first()).toHaveAttribute("href", "#formulare");
  const button = page.locator('.contents button[aria-expanded="false"]');
  await button.waitFor({ state: "attached" });
  if (await button.isVisible()) await button.click();
  await page.locator('.contents a[href="#formulare"]').click();
  await expect(page.locator("#formulare")).toBeFocused();
  await expect(page.locator(".office-jump")).toHaveText("Kontakt vor Ort");
  const mainForm = page.getByRole("link", { name: "Gewerbeanmeldung Neuer Tab", exact: true });
  await expect(mainForm.getByText("↗")).toBeVisible();
  await expect(mainForm.getByText("Neuer Tab")).toHaveCSS("clip-path", "inset(50%)");
  const target = page.waitForEvent("popup");
  await mainForm.click();
  const popup = await target;
  await expect(popup.locator("h1")).toContainText("Gewerbeanmeldung");
  expect(await popup.evaluate(() => document.referrer)).toBe("");
  await popup.close();
});
test("Kfz · Kreisstelle und Mehrfachzuständigkeit", async ({ page }) => {
  await page.goto("/?service=123808390&area=10577");
  await expect(page.locator("#stelle > .office > h3")).toHaveText("Kreiszulassungsstelle");
  await chooseLocation(page, "Falkensee");
  await expect(page).toHaveURL(/area=10688/);
  await expect(page.locator("#stelle > .office > h3")).toHaveCount(2);
});

test("Gegenprobe · abweichendes Formularziel und Stellen umgekehrt", async ({ page }) => {
  await page.goto("http://127.0.0.1:4194/?service=100036813&area=10577");
  await expect(page.locator('a[href="https://example.invalid/blocked"]')).toHaveCount(2);
  await expect(page.locator(".office-map .lucide-map-pin")).toHaveCount(0);

  await expect(page.locator("#stelle").getByText(/Montag 9 bis 12 Uhr/)).toBeVisible();
  await page.goto("http://127.0.0.1:4194/?service=108306159&area=10651");
  await expect(page.locator("#stelle > .office > h3")).toHaveText([
    "Straßenverwaltung",
    "Gemeinde Brieselang",
  ]);
});
test("Unabhängige Abrufe zeigen die neue Fassung und danach den Ausfall", async ({
  page,
}, info) => {
  const service = info.project.name === "Mobil" ? "99004" : "99005";
  await page.goto(`/?service=${service}&area=10577`);
  await expect(page.locator("h1")).toHaveText("Testfassung 1");
  await page.reload();
  await expect(page.locator("h1")).toHaveText("Testfassung 2");
  await page.reload();
  await expect(page.getByRole("alert")).toContainText("vorübergehend");
  await expect(page.locator("main")).not.toContainText("Testfassung");
});

test("E2E-06 · nach Formularausfall erscheint das Sprungziel beim Wiederholen", async ({
  page,
}, info) => {
  const area = info.project.name === "Mobil" ? "10578" : "10608";
  await page.goto(`http://127.0.0.1:4194/?service=99009&area=${area}`);
  const jump = page.locator('.contents a[href="#formulare"]');
  await expect(page.getByRole("alert")).toContainText("Formulare");
  await expect(jump).toHaveCount(0);
  await expect(page.locator("#stelle")).toContainText("Prüfstelle");
  await page.getByRole("button", { name: "Erneut versuchen" }).click();
  await expect(jump).toHaveCount(1);
  await expect(page.locator("#formulare a")).toHaveCount(2);
  await expect(page.getByRole("alert")).toHaveCount(0);
});
