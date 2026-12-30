import { expect, test } from "vitest";
import {
  assertBlockedHeaders,
  assertDocumentHeaders,
  assertRateLimit,
} from "../../scripts/probe-headers.mjs";

const errorHeaders = {
  "strict-transport-security": "max-age=86400",
  "content-type": "text/html; charset=utf-8",
  "content-security-policy": "default-src 'none'; form-action 'none'",
};

test("Proxyprobe erkennt fehlende Header auf gesperrten Betriebswegen", () => {
  assertBlockedHeaders(errorHeaders);
  for (const key of Object.keys(errorHeaders)) {
    expect(() => assertBlockedHeaders({ ...errorHeaders, [key]: undefined })).toThrow();
  }
});

test("Proxyprobe erkennt fehlende Nonces und eine doppelte Fehlerrichtlinie", () => {
  const policy = "script-src 'self' 'nonce-abc123'; form-action 'self'";
  const check = (value) =>
    assertDocumentHeaders({ ...errorHeaders, "content-security-policy": value });
  check(policy);
  expect(() => check("script-src 'self'")).toThrow();
  expect(() => check(`${policy}, form-action 'none'`)).toThrow();
});

test("Drosselung behält Status, Sicherheit und den Typ der Antwort", async () => {
  const headers = {
    ...errorHeaders,
    "content-type": "text/plain; charset=utf-8",
    "x-content-type-options": "nosniff",
  };
  function probe(limited) {
    const responses = [
      new Response("Start", {
        headers: { "content-security-policy": "script-src 'self' 'nonce-abc'" },
      }),
      limited,
    ];
    return assertRateLimit(() => responses.shift());
  }
  await probe(new Response("Zu viele Anfragen", { status: 429, headers }));
  for (const key of ["content-type", "x-content-type-options", "strict-transport-security"]) {
    const invalid = new Headers(headers);
    invalid.delete(key);
    await expect(
      probe(new Response(new Uint8Array(), { status: 429, headers: invalid })),
    ).rejects.toThrow();
  }
  await expect(
    probe(new Response("Zu viele Anfragen", { status: 200, headers })),
  ).rejects.toThrow();
});
