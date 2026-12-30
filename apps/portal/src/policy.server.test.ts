import { loadRegistry } from "@sva/portal-config/server";
import { afterEach, expect, test, vi } from "vitest";
import { getDocumentNonce } from "./document-nonce";
import { renderWithPolicy } from "./policy.server";
import { portalContext } from "./registry.server";

afterEach(() => vi.unstubAllEnvs());

function localView() {
  const portal = loadRegistry(undefined)("localhost");
  if (!portal) throw Error("Vorschau fehlt");
  const { view } = portalContext(portal, "localhost");
  return {
    ...view,
    login: undefined,
    analytics: null,
    presentation: { ...view.presentation, neurabot: null },
  };
}

async function render() {
  const nonce = getDocumentNonce();
  await Promise.resolve();
  expect(getDocumentNonce()).toBe(nonce);
  expect(nonce).toMatch(/^[a-zA-Z0-9+/]{32}$/);
  return new Response(nonce, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}

test("Parallele Dokumente behalten eigene Nonces und getrennte Freigaben", async () => {
  vi.stubEnv("PORTAL_OIDC_ISSUER", "https://login.example.org/realm/test");
  const view = localView();
  const [local, extended] = await Promise.all([
    renderWithPolicy(view, render),
    renderWithPolicy(
      {
        ...view,
        login: "Anmelden",
        analytics: { siteId: 1, endpoint: "https://stats.example.org/matomo.php" },
        presentation: { ...view.presentation, neurabot: { name: "Hilfe", id: "test" } },
      },
      render,
    ),
  ]);
  expect(getDocumentNonce()).toBeUndefined();
  const nonces = new Set<string>();
  for (const response of [local, extended]) {
    const nonce = await response.text();
    nonces.add(nonce);
    const policy = response.headers.get("Content-Security-Policy");
    expect(policy).toContain("default-src 'none'");
    expect(policy).toContain(`script-src 'self' 'nonce-${nonce}'`);
    expect(policy).toContain(`style-src 'self' 'nonce-${nonce}'`);
    expect(policy).not.toMatch(/unsafe-inline|unsafe-eval|\*/);
  }
  expect(nonces.size).toBe(2);
  const restricted = local.headers.get("Content-Security-Policy");
  expect(restricted).toContain("form-action 'self';");
  expect(restricted).toContain("connect-src 'self';");
  expect(restricted).toContain("frame-src 'none'");
  const enabled = extended.headers.get("Content-Security-Policy");
  expect(enabled).toContain("form-action 'self' https://login.example.org;");
  expect(enabled).toContain("connect-src 'self' https://stats.example.org;");
  expect(enabled).toContain("frame-src https://prod-chat-app.neurabot.neuraflow.de");
});

test("JSON und leere Antworten erhalten keine Dokumentrichtlinie", async () => {
  for (const response of [Response.json({}), new Response(null, { status: 204 })]) {
    expect(await renderWithPolicy(localView(), () => response)).toBe(response);
    expect(response.headers.has("Content-Security-Policy")).toBe(false);
  }
});

test("Ein abgebrochener Renderdurchlauf hinterlässt keine Nonce", async () => {
  await expect(
    renderWithPolicy(localView(), () => {
      throw Error("Abbruch");
    }),
  ).rejects.toThrow("Abbruch");
  expect(getDocumentNonce()).toBeUndefined();
});
