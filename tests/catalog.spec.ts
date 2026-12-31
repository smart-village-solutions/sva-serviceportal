import { expect, test } from "@playwright/test";

test("E2E-09 · Ortsleistung und Rückweg", async ({ page }) => {
  await page.goto("/?page=az");
  await expect(page.getByText("Streetworker")).toHaveCount(0);
  await page.locator("button.place").click();
  await page.getByRole("dialog").getByRole("button", { name: "Rathenow", exact: true }).click();
  await expect(page.locator(".region")).toContainText("Rathenow");
  await page.getByRole("link", { name: "S", exact: true }).click();
  await page.getByText("Streetworker").click();
  await page.getByText("Zurück zu A–Z").click();
  await expect(page.locator(".letters .current")).toHaveText("S");
  await expect(page).toHaveURL(/area=10577/);
  await expect(page.getByText("Streetworker")).toHaveCount(1);
});

test("E2E-09 · überlappende BUS-Seiten im Katalog", async ({ page }) => {
  await page.goto("http://127.0.0.1:4194/?page=az&area=10577&letter=S");
  await expect(page.locator(".rows a")).toHaveCount(20);
  const requests: string[] = [];
  page.on("request", (r) => {
    if (r.method() === "POST" && !r.url().endsWith("/_usage")) requests.push(r.url());
  });
  await page.getByText("Weiter", { exact: true }).click();
  await expect(page.locator(".rows a")).toHaveText(["Streetworker"]);
  expect(requests).toEqual([]);
  await page.getByText("Streetworker").click();
  await page.getByText("Zurück zu A–Z").click();
  await expect(page.locator(".pagination")).toContainText("2 / 2");
  await expect(page.locator(".rows a")).toHaveText(["Streetworker"]);
});

test("E2E-09 · Bei langsamer Antwort sofort den gewählten Buchstaben zeigen", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  let release!: () => void;
  const gate = new Promise<void>((done) => {
    release = done;
  });
  await page.route("**/*", async (route) => {
    if (route.request().method() === "POST") await gate;
    await route.continue();
  });
  await page.getByRole("link", { name: "A", exact: true }).click();
  try {
    await expect(page.getByRole("main").getByRole("status")).toContainText("Leistungen mit A");
    await expect(page.locator(".letters .current")).toHaveText("A");
    await expect(page.locator(".catalog-skeleton")).toBeInViewport();
    await expect(page.locator("main .rows a")).toHaveCount(0);
  } finally {
    release();
  }
  await expect(page.locator(".catalog-skeleton")).toHaveCount(0);
  await expect(page).toHaveURL(/letter=A/);
});
test("E2E-09 · Sofortiger A–Z-Wechsel während der Ortswahl behält Rathenow", async ({ page }) => {
  await page.goto("/de/", { waitUntil: "networkidle" });
  let release!: () => void;
  const gate = new Promise<void>((done) => {
    release = done;
  });
  await page.route("**/*", async (route) => {
    const body = route.request().postData();
    if (body?.includes("10577") && !body.includes("az")) await gate;
    await route.continue();
  });
  try {
    await page.locator("button.place").click();
    await page.getByRole("dialog").getByRole("button", { name: "Rathenow", exact: true }).click();
    await expect(page.locator("main")).toHaveAttribute("aria-busy", "true");
    const link = page.locator("header nav a").filter({ hasText: "A–Z" }).first();
    await expect(link).toHaveAttribute("href", /10577/);
    await link.press("Enter");
    await expect(page).toHaveURL(/10577.*az/);
  } finally {
    release();
  }
  await expect(page.locator(".region")).toContainText("Rathenow");
  await expect(page.locator(".letters")).toBeVisible();
});
