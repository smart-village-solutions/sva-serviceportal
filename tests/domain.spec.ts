import { get } from "node:http";
import { expect, test } from "@playwright/test";

function request(port: number, host: string, path = "/") {
  return new Promise<{ status: number | undefined; body: string }>((resolve, reject) => {
    get(
      {
        hostname: "127.0.0.1",
        port,
        path,
        headers: {
          host,
          "X-Forwarded-Host": "b.localhost",
          Forwarded: "host=b.localhost",
          accept: "text/html",
        },
      },
      (response) => {
        let body = "";
        response.setEncoding("utf8");
        response.on("data", (chunk) => {
          body += chunk;
        });
        response.on("end", () => resolve({ status: response.statusCode, body }));
        response.on("error", reject);
      },
    ).on("error", reject);
  });
}
test("Einzelbetrieb und unbekannte Hosts bleiben geschlossen", async () => {
  const a = await request(4194, "localhost:4194");
  expect(a.status).toBe(200);
  expect(a.body).toContain("Serviceportal Havelland");
  for (const res of await Promise.all([
    request(4194, "b.localhost"),
    request(4193, "unknown.localhost"),
    request(4193, "unknown.localhost", "/?portalId=havelland"),
  ])) {
    expect(res.status).toBe(421);
    expect(res.body).not.toMatch(/Havelland|Beispielstadt/);
  }
});
test("Parallele Anfragen trennen Portal, Gebiet und BUS-Zugang", async () => {
  const [a, b] = await Promise.all([
    request(4193, "localhost:4193", "/?service=101688305&portalId=demo"),
    request(4193, "b.localhost:4193", "/?service=101688305&portalId=havelland"),
  ]);
  for (const res of [a, b]) {
    expect(res.status).toBe(200);
    expect(res.body).toContain("Wohngeld erstmalig");
    expect(res.body).not.toMatch(/portal@demo.example|demo-http-only|synthetic-http-test/);
  }
  expect(a.body).toContain("Serviceportal Havelland");
  expect(a.body).not.toContain("Beispielstadt");
  expect(b.body).toContain("Beispielstadt");
  expect(b.body).not.toMatch(/Havelland|Rathenow/);
});
test("Fremde Gebiets-ID liefert keine örtliche Auskunft", async ({ page }) => {
  await page.goto("/?service=101688305&area=901");
  await expect(page.getByRole("alert")).toContainText("Ort ist im Portal nicht verfügbar");
  await expect(page.getByRole("combobox")).toHaveValue("");
  await expect(page.getByRole("heading", { name: "Zuständige Stelle" })).toHaveCount(0);
});

test("Domainwechsel im selben Browser trennt auch Navigation und Seitentitel", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Serviceportal Havelland");
  await page.goto("http://b.localhost:4193/?page=suche");
  await expect(page).toHaveTitle("Leistung suchen · Beispielstadt");
  await expect(page.locator(".region")).toContainText("Beispielstadt");
  await page.getByRole("link", { name: /Wohngeld erstmalig/ }).click();
  await expect(page.getByRole("heading", { name: "Zuständige Stelle" })).toBeVisible();
  await expect(page.locator("body")).not.toContainText("Havelland");
  await page.goto("http://127.0.0.1:4193/");
  await expect(page.locator(".region")).toContainText("Gebiet: Havelland");
  await expect(page.locator("body")).not.toContainText("Beispielstadt");
});
