import { expect, test } from "@playwright/test";

test("Ohne Übersichtsgeometrie bleiben die Orte ohne fremde Karteninhalte auswählbar", async ({
  page,
}) => {
  await page.goto("http://b.localhost:4193/de/karte/");
  await expect(page.locator("main .municipal-map, main .map-credit")).toHaveCount(0);
  await expect(page.locator("main")).not.toContainText("Havelland");
  await expect(page.locator(".location-list a").first()).toBeVisible();
  await page.locator(".location-list a").first().click();
  await expect(page.locator("main h1")).toBeVisible();
  await expect(page.locator("body")).not.toContainText("Havelland");
});
