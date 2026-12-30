import assert from "node:assert/strict";

export function assertBlockedHeaders(headers) {
  assert.ok(headers["strict-transport-security"]);
  assert.match(headers["content-type"], /^text\/html/);
  assert.match(headers["content-security-policy"], /form-action 'none'/);
}

export function assertDocumentHeaders(headers) {
  assert.ok(headers["strict-transport-security"]);
  const policy = headers["content-security-policy"];
  assert.match(policy, /script-src 'self' 'nonce-[A-Za-z0-9+/]+'/);
  assert.doesNotMatch(policy, /form-action 'none'/);
}

export async function assertRateLimit(getLocal) {
  const first = await getLocal();
  assert.equal(first.status, 200);
  assert.match(first.headers.get("content-security-policy"), /script-src 'self' 'nonce-/);
  const limited = await getLocal();
  assert.equal(limited.status, 429);
  assert.match(limited.headers.get("content-type"), /^text\/plain/);
  assert.ok(limited.headers.get("strict-transport-security"));
  assert.equal(limited.headers.get("x-content-type-options"), "nosniff");
  assert.match(await limited.text(), /Zu viele Anfragen/);
}
