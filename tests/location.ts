import type { Page } from "@playwright/test";

export async function chooseLocation(page: Page, name: string) {
  await page.locator(".region button.place").click();
  await page.getByRole("dialog").getByRole("button", { name, exact: true }).click();
}
