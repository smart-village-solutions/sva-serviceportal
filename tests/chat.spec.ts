import { expect, test } from "@playwright/test";

test("Chat lädt erst auf Aufruf und bleibt auf das konfigurierte Portal begrenzt", async ({
  page,
}) => {
  const requests: string[] = [];
  await page.route("https://prod-chat-app.neurabot.neuraflow.de/**", async (route) => {
    const req = route.request();
    requests.push(req.url());
    expect(req.headers().referer).toBeUndefined();
    await route.fulfill({
      contentType: "text/html",
      body: "<html lang='de'><title>Test</title><p>Chat bereit</p></html>",
    });
  });
  await page.goto("/?area=10577&service=101688305");
  const button = page.getByRole("button", { name: "Theo fragen" });
  await expect(button).toBeVisible();
  expect(requests).toEqual([]);
  await button.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Chat mit Theo" });
  await expect(dialog.frameLocator("iframe").getByText("Chat bereit")).toBeVisible();
  expect(requests).toEqual([
    "https://prod-chat-app.neurabot.neuraflow.de/?neurabot-config-id=11111111-2222-4333-8444-555555555555",
  ]);
  await expect(dialog.getByRole("link")).toHaveAttribute("href", requests[0] ?? "");
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.keyboard.press("Escape");
  await expect(page.locator(".chat-panel iframe")).toHaveCount(0);
  await expect(button).toBeFocused();
  await expect(page.locator(".region")).toContainText("Rathenow");
  await page.goto("http://b.localhost:4193/");
  await expect(page.locator(".chat-launch")).toHaveCount(0);
});
