import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { chooseLocation } from "./location";

test("Notfallsperre des Betriebs ist portalgebunden und lässt Kontakt erreichbar", async ({
  page,
}) => {
  const suffix = "/?area=10688&service=101688305";
  await page.goto(`http://strict.localhost:4193${suffix}`);
  await expect(page.getByText(/Ein externer Zugang ist vorübergehend deaktiviert/)).toBeVisible();
  await expect(page.locator("main a[href*='art=miete']")).toHaveCount(0);
  await expect(page.locator("main a[href*='art=eigentum']")).toHaveCount(1);
  await expect(page.getByRole("link", { name: "Hilfe und Kontakt", exact: true })).toBeVisible();
  await expect(page.getByText(/144 Wohnen/)).toBeVisible();
  await page.goto(suffix);
  await expect(page.locator("main a[href*='art=miete']")).toHaveCount(1);
});

test("E2E-14 · lokale Mailübergabe aus Leistung und Stelle ohne Suchtext oder alten Ortsbezug", async ({
  page,
}) => {
  // Simulierter Mailclient mit lokaler Zustellung. Kein Systemprogramm und kein SMTP.
  const inbox = mkdtempSync(join(tmpdir(), "portal-inbox-"));
  let delivered = 0;
  try {
    await page.exposeFunction("receiveDraft", (href: string) => {
      const draft = new URL(href);
      expect(draft.protocol).toBe("mailto:");
      expect(draft.pathname).toBe("feedback@portal.example");
      expect([...draft.searchParams.keys()]).toEqual(["subject", "body"]);
      const subject = draft.searchParams.get("subject");
      expect(subject).not.toMatch(/[\r\n]/);
      const message = [
        "From: test@portal.example",
        `To: ${draft.pathname}`,
        `Subject: ${subject}`,
        "Content-Type: text/plain; charset=UTF-8",
        "",
        draft.searchParams.get("body"),
      ].join("\r\n");
      writeFileSync(join(inbox, `${delivered++}.eml`), message, { flag: "wx", mode: 0o600 });
    });
    await page.addInitScript(() => {
      document.addEventListener(
        "click",
        (event) => {
          const anchor =
            event.target instanceof Element ? event.target.closest('a[href^="mailto:"]') : null;
          if (anchor instanceof HTMLAnchorElement) {
            event.preventDefault();
            void (
              window as Window &
                typeof globalThis & { receiveDraft: (href: string) => Promise<void> }
            ).receiveDraft(anchor.href);
          }
        },
        true,
      );
    });
    await exerciseFeedback(page, inbox);
  } finally {
    rmSync(inbox, { recursive: true, force: true });
  }
});

async function exerciseFeedback(page: Page, inbox: string) {
  await page.goto("/?area=10577");
  const input = page.getByLabel("Ihr Anliegen");
  await input.fill("probe-share-74e9");
  await input.press("Enter");
  await page.getByRole("link", { name: /Wohngeld erstmalig/ }).click();
  await chooseLocation(page, "Falkensee");
  await expect(page.getByText(/144 Wohnen/)).toBeVisible();
  for (const target of ["Leistung", "Behörde"]) {
    if (target === "Behörde") {
      await page.goto("/?area=10688&page=behoerden&office=7100");
    }
    for (const lang of ["de", "en"]) {
      if (lang === "en") await page.getByRole("link", { name: "English" }).click();
      const label = lang === "en" ? "Report a problem" : "Fehler melden";
      await page.getByRole("link", { name: label, exact: true }).click();
      await verifyDelivery(inbox, target, lang, label);
    }
  }
}

async function verifyDelivery(inbox: string, target: string, lang: string, label: string) {
  const index = (target === "Leistung" ? 0 : 2) + (lang === "en" ? 1 : 0);
  await expect.poll(() => readdirSync(inbox).length).toBe(index + 1);
  const message = readFileSync(join(inbox, `${index}.eml`), "utf8");
  const boundary = message.indexOf("\r\n\r\n");
  expect(message.slice(0, boundary)).toContain("To: feedback@portal.example");
  expect(message.slice(0, boundary)).toContain(label);
  expect(message).not.toMatch(/Rathenow|10577|probe-share-|ref=|offset=/);
  const body = message.slice(boundary + 4);
  expect(body).toContain("Falkensee (10688)");
  expect(body).toContain(target === "Leistung" ? "Wohngeld" : "Beispielstelle Falkensee");

  const url = new URL(body.split("\r\n").at(-1) ?? "");
  expect(url.pathname).toContain(
    `/${lang}/orte/10688-falkensee/${target === "Leistung" ? "leistungen/101688305-" : "behoerden/7100/"}`,
  );
  expect(url.search).toBe("");
}
