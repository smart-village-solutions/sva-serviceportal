import { expect, test } from "@playwright/test";

test("HTTP-Testdienst unterscheidet Störungen und leere Listen", async ({ page }) => {
  for (const q of ["test-limit", "test-error", "test-format"]) {
    await page.goto("/");
    await page.getByLabel("Ihr Anliegen").fill(q);
    await page.getByLabel("Ihr Anliegen").press("Enter");
    await expect(page.getByRole("alert")).toContainText(
      q === "test-limit" ? "Bitte warten" : "Versuchen Sie es später",
    );
    await expect(page.getByText("0 Treffer")).toHaveCount(0);
  }
  await page.goto("/");
  await page.getByLabel("Ihr Anliegen").fill("test-delay");
  await page.getByLabel("Ihr Anliegen").press("Enter");
  await expect(page.getByRole("status").filter({ hasText: "Wird geladen…" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Wohngeld erstmalig/ })).toBeVisible();
});
