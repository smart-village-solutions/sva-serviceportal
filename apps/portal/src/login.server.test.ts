import { generateKeyPairSync, sign } from "node:crypto";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { login, loginView } from "./login.server";

const host = "portal.example.org";
const origin = "https://portal.example.org";
const issuer = "https://identity.example.org";
const callback = `${origin}/auth/callback`;
const back = "/de/hilfe/?area=123";
const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
let nonce = "";
let overrides: Record<string, unknown> = {};
function signedToken() {
  const now = Math.floor(Date.now() / 1000);
  const parts = [
    { alg: "RS256", kid: "test" },
    { iss: issuer, aud: "portal", sub: "person", nonce, iat: now, exp: now + 60, ...overrides },
  ]
    .map((obj) => Buffer.from(JSON.stringify(obj)).toString("base64url"))
    .join(".");
  return `${parts}.${sign("sha256", Buffer.from(parts), privateKey).toString("base64url")}`;
}
function mockProvider(input: URL | string) {
  switch (String(input).slice(issuer.length)) {
    case "/.well-known/openid-configuration":
      return Response.json({
        issuer,
        authorization_endpoint: `${issuer}/authorize`,
        token_endpoint: `${issuer}/token`,
        jwks_uri: `${issuer}/keys`,
      });
    case "/keys":
      return Response.json({ keys: [{ ...publicKey.export({ format: "jwk" }), kid: "test" }] });
    case "/token":
      return Response.json({ access_token: "test", token_type: "Bearer", id_token: signedToken() });
    default:
      throw Error("unexpected request");
  }
}
beforeEach(() => {
  for (const [k, v] of Object.entries({
    PORTAL: "sample",
    CLIENT_ID: "portal",
    CLIENT_SECRET: "fixture",
    REDIRECT_URI: callback,
    ISSUER: issuer,
  }))
    vi.stubEnv(`PORTAL_OIDC_${k}`, v);
  vi.stubGlobal("fetch", async (input: URL | string) => mockProvider(input));
});
afterEach(() => {
  overrides = {};
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
function handle(path: string, cookie = "", init: RequestInit = {}) {
  return login(
    new Request(`${origin}/auth/${path}`, { ...init, headers: { cookie, ...init.headers } }),
    "sample",
    host,
  );
}
function post(
  path: string,
  cookie = "",
  returnTo = back,
  source = origin,
  metadata: Record<string, string> = {},
) {
  const body = new URLSearchParams({ back: returnTo }).toString();
  return handle(path, cookie, {
    method: "POST",
    body,
    headers: {
      ...metadata,
      origin: source,
      "content-type": "application/x-www-form-urlencoded",
      "content-length": String(body.length),
    },
  });
}
function readCookie(r: Response) {
  const value = r.headers.get("set-cookie") ?? "";
  expect(value).toContain("Secure; HttpOnly; SameSite=Lax");
  return value.split(";")[0] ?? "";
}
async function begin() {
  const r = await post("login");
  const location = new URL(r.headers.get("location") ?? "");
  expect(location.searchParams.get("code_challenge_method")).toBe("S256");
  nonce = location.searchParams.get("nonce") ?? "";
  return {
    path: `callback?code=sample&state=${location.searchParams.get("state")}`,
    pending: readCookie(r),
  };
}
test("Nur das konfigurierte Portal auf dem registrierten Host bietet Login an", async () => {
  expect(loginView("sample", host)).toEqual({ login: "", registration: false });
  expect(loginView("other", host)).toEqual({});
  expect(loginView("sample", "other.example.org")).toEqual({});
  expect((await post("login", "", "https://other.example.org/de/")).status).toBe(400);
  expect((await post("logout", "", back, "https://other.example.org")).status).toBe(403);
  vi.stubEnv("PORTAL_OIDC_CLIENT_SECRET", "");
  expect((await handle("session")).status).toBe(404);
});
test("Sitzungswechsel, einmalige Rückkehr und lokale Abmeldung", async () => {
  const { pending, path } = await begin();
  expect((await handle(path)).status).toBe(400);
  const result = await handle(path, pending);
  expect(result.headers.get("location")).toBe(back);
  const key = readCookie(result);
  expect(key).not.toBe(pending);
  expect((await handle(path, pending)).status).toBe(400);
  expect((await handle("session", key)).status).toBe(200);
  expect((await post("logout", key)).status).toBe(303);
  expect((await handle("session", key)).status).toBe(204);
});
test("Falsche Nonce verhindert eine Sitzung", async () => {
  const { pending, path } = await begin();
  nonce = "wrong";
  const result = await handle(path, pending);
  expect(result.headers.get("location")).toBe(`${back}#login-error`);
  expect(result.headers.get("set-cookie")).toContain("Max-Age=0");
});

test.each([{ iss: "https://other.example.org" }, { exp: 1 }, { aud: "other" }])(
  "Ungültige Token-Angaben %j verhindern eine Sitzung",
  async (claims) => {
    const { path, pending } = await begin();
    overrides = claims;
    const result = await handle(path, pending);
    expect(result.headers.get("location")).toBe(`${back}#login-error`);
    expect(result.headers.get("set-cookie")).toContain("Max-Age=0");
  },
);
test("Abgelaufene Sitzung und abgelaufener Anmeldevorgang werden verworfen", async () => {
  const active = await begin();
  const session = readCookie(await handle(active.path, active.pending));
  const pending = await begin();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(Date.now() + 301000);
  expect((await handle(pending.path, pending.pending)).status).toBe(400);
  expect((await handle("session", session)).status).toBe(200);
  vi.setSystemTime(Date.now() + 1800000);
  expect((await handle("session", session)).status).toBe(204);
});
test("Abbruch und Ausfall führen zurück zur Recherche", async () => {
  const { path, pending } = await begin();
  const aborted = await handle(path.replace("code=sample", "error=access_denied"), pending);
  expect(aborted.headers.get("location")).toBe(`${back}#login-error`);
  vi.stubGlobal("fetch", async () => {
    throw Error("offline");
  });
  expect((await post("login")).headers.get("location")).toBe(`${back}#login-error`);
});

test("Bei no-referrer nur eindeutige Formularnavigation aus derselben Origin zulassen", async () => {
  const metadata = {
    "sec-fetch-site": "same-origin",
    "sec-fetch-mode": "navigate",
    "sec-fetch-dest": "document",
  };
  const send = (extra: Record<string, string>) => post("login", "", back, "null", extra);
  const valid = await send(metadata);
  expect(new URL(valid.headers.get("location") ?? "").origin).toBe(issuer);
  for (const headers of [
    {},
    { ...metadata, "sec-fetch-site": "same-site" },
    { ...metadata, "sec-fetch-site": "cross-site" },
    { ...metadata, "sec-fetch-mode": "cors" },
    { ...metadata, "sec-fetch-dest": "iframe" },
  ]) {
    expect((await send(headers)).status).toBe(403);
  }
  expect((await post("logout", "", back, "https://other.example.org", metadata)).status).toBe(403);
});

test("Getrennte Profile, erneute Anmeldung, Versionskonflikte und Löschung", async ({
  onTestFinished,
}) => {
  const { mkdtempSync, rmSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const root = mkdtempSync(join(tmpdir(), "portal-profile-"));
  onTestFinished(() => rmSync(root, { recursive: true, force: true }));
  vi.stubEnv("PORTAL_PROFILE_DB", join(root, "test.sqlite"));
  async function signIn(subject: string) {
    overrides = { sub: subject };
    const { path, pending } = await begin();
    return readCookie(await handle(path, pending));
  }
  const read = async (cookie: string) => (await handle("profile", cookie)).json();
  const write = (
    cookie: string,
    binding: string,
    version: string,
    profile: unknown,
    source = origin,
  ) => {
    const body = JSON.stringify({ profile, version });
    return login(
      new Request(`${origin}/auth/profile`, {
        method: "POST",
        body,
        headers: {
          cookie,
          "x-portal-profile": binding,
          origin: source,
          "content-type": "application/json",
          "content-length": String(Buffer.byteLength(body)),
          "sec-fetch-site": "same-origin",
        },
      }),
      "sample",
      host,
      { "123": "Nord" },
    );
  };
  const a = await signIn("first");
  const { binding } = await read(a);
  const prefs = {
    items: [
      { kind: "office", area: "123", name: "Rathaus", id: "40" },
      { kind: "service", name: "Wohngeld", id: "60" },
    ],
    language: "en",
    area: "123",
    display: { size: "125", dark: true, links: true },
  };
  expect((await write(a, binding, "", prefs, "https://other.example.org")).status).toBe(403);
  expect((await write(a, binding, "", { ...prefs, area: "999" })).status).toBe(400);
  expect((await write(a, binding, "", prefs, "null")).status).toBe(200);
  expect((await write(a, binding, "", { items: [] })).status).toBe(409);
  await post("logout", a);
  expect((await handle("profile", a)).status).toBe(204);
  const b = await signIn("second");
  expect((await read(b)).profile).toEqual({ items: [] });
  expect((await write(b, binding, "", prefs)).status).toBe(403);
  const next = await signIn("first");
  const saved = await read(next);
  expect(saved.profile).toEqual(prefs);
  expect((await write(next, saved.binding, saved.version, { items: [] })).status).toBe(200);
  expect((await read(next)).profile).toEqual({ items: [] });
});

test("Sitzungs- und Profilzugang bleiben an die aktive Konfiguration gebunden", async () => {
  vi.stubEnv("PORTAL_PROFILE_DB", undefined);
  expect((await handle("profile")).status).toBe(404);
  expect((await handle("session", "", { method: "POST" })).status).toBe(404);
  expect((await handle("login")).status).toBe(403);
  vi.stubEnv("PORTAL_PROFILE_DB", ":memory:");
  vi.stubEnv("PORTAL_PROFILE_NAME", "Mein Portal");
  vi.stubEnv("PORTAL_OIDC_REGISTRATION", "1");
  expect(loginView("sample", host)).toMatchObject({
    profileName: "Mein Portal",
    registration: true,
  });
  expect((await handle("profile", "", { method: "POST" })).status).toBe(401);
  vi.stubEnv("PORTAL_OIDC_PORTAL", undefined);
  expect((await handle("session")).status).toBe(404);
});
test("Unvollständige Formulare lösen keine Weiterleitung aus", async () => {
  for (const length of [undefined, "8193", "0", "abc", "-1", "1.5"]) {
    const headers: Record<string, string> = {
      origin,
      "content-type": "application/x-www-form-urlencoded",
    };
    if (length !== undefined) headers["content-length"] = length;
    const result = await handle("login", "", {
      method: "POST",
      headers,
      body: length === "0" ? "" : "back=/de/",
    });
    expect(result.status).toBe(400);
    expect(result.headers.has("location")).toBe(false);
  }
});
