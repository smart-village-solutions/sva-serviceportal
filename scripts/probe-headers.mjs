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
