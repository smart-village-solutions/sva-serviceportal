import { expect, test } from "vitest";
import { assertBlockedHeaders, assertDocumentHeaders } from "../../scripts/probe-headers.mjs";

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
