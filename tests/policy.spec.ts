import { expect, test } from "@playwright/test";

test("Jedes Dokument erhält eine eigene CSP für Skripte und Portalgestaltung", async ({ page }) => {
  const violations: string[] = [];
  page.on("console", (message) => {
    if (/content security policy/i.test(message.text())) violations.push(message.text());
  });
  // Auch abgefangene EvalError lösen ein CSP-Ereignis aus.
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) => {
      console.error("Content Security Policy", event.effectiveDirective, event.blockedURI);
    });
  });
  const nonces = new Set<string>();
  for (const path of ["/de/", "/de/hilfe/"]) {
    const response = await page.goto(path);
    const policy = response?.headers()["content-security-policy"] ?? "";
    expect(policy).toContain("default-src 'none'");
    expect(policy).toContain("form-action 'self'");
    expect(policy).not.toMatch(/unsafe-inline|unsafe-eval|\*/);
    const nonce = policy.match(/script-src 'self' 'nonce-([^']+)'/)?.[1];
    expect(nonce).toBeTruthy();
    expect(policy).toContain(`style-src 'self' 'nonce-${nonce}'`);
    nonces.add(nonce ?? "");
    await expect(page.locator("style").first()).toHaveJSProperty("nonce", nonce);
    await expect(page.locator("script:not([src])").first()).toHaveJSProperty("nonce", nonce);
  }
  expect(nonces.size).toBe(2);
  expect(violations).toEqual([]);
});

test("Formularziele bleiben an die aktivierte Anmeldung gebunden", async ({ request }) => {
  const local = await request.get("/de/");
  const login = await request.get("http://127.0.0.1:4195/de/");
  expect(local.headers()["content-security-policy"]).toContain("form-action 'self';");
  expect(login.headers()["content-security-policy"]).toContain(
    "form-action 'self' https://identity.example.org;",
  );
});

test("Der Browser blockiert Styles ohne Nonce", async ({ page }) => {
  await page.goto("/de/");
  const result = await page.evaluate(() => {
    const style = document.createElement("style");
    style.textContent = ":root { --policy-test: applied }";
    document.head.append(style);
    const value = getComputedStyle(document.documentElement).getPropertyValue("--policy-test");
    style.remove();
    return value;
  });
  expect(result).toBe("");
});
