import * as oidc from "openid-client";

const cookie = "__Host-portal";
const lifetime = 1800;
type Pending = { verifier: string; state: string; nonce: string; back: string };
type Session = { owner: string; expires: number } & (
  | { pending: Pending }
  | { subject: string; binding: string }
);
const sessions = new Map<string, Session>();

function settings(id: string, host: string) {
  const {
    PORTAL_OIDC_PORTAL,
    PORTAL_OIDC_CLIENT_ID: client,
    PORTAL_OIDC_CLIENT_SECRET: secret,
    PORTAL_OIDC_ISSUER: issuer,
    PORTAL_OIDC_REDIRECT_URI: callback,
  } = process.env;
  if (
    id !== PORTAL_OIDC_PORTAL ||
    !issuer?.startsWith("https://") ||
    !client ||
    !secret ||
    callback !== `https://${host}/auth/callback`
  )
    return null;
  return {
    client,
    secret,
    issuer,
    callback,
    origin: `https://${host}`,
    owner: JSON.stringify([id, host, issuer, client]),
  };
}
type Settings = NonNullable<ReturnType<typeof settings>>;
export function loginView(
  id: string,
  host: string,
): { login?: string; registration?: boolean; profileName?: string } {
  if (!settings(id, host)) return {};
  return {
    ...(process.env.PORTAL_PROFILE_DB
      ? { profileName: process.env.PORTAL_PROFILE_NAME || "" }
      : {}),
    login: process.env.PORTAL_OIDC_LABEL || "",
    registration: process.env.PORTAL_OIDC_REGISTRATION === "1",
  };
}
async function provider(s: Settings) {
  const config = await oidc.discovery(
    new URL(s.issuer),
    s.client,
    undefined,
    oidc.ClientSecretBasic(s.secret),
    { timeout: 5, execute: [oidc.enableNonRepudiationChecks] },
  );
  config.timeout = 5;
  return config;
}
function response(status: number, headers: Record<string, string> = {}) {
  return new Response(null, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
      "X-Robots-Tag": "noindex",
      ...headers,
    },
  });
}
function redirect(location: string, key = "", seconds = 0) {
  return response(303, {
    Location: location,
    "Set-Cookie": `${cookie}=${key}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${seconds}`,
  });
}
function store(data: Session, location: string, seconds: number) {
  const key = oidc.randomState();
  sessions.set(key, data);
  return redirect(location, key, seconds);
}
async function start(s: Settings, back: string) {
  const config = await provider(s);
  const pending = {
    back,
    verifier: oidc.randomPKCECodeVerifier(),
    state: oidc.randomState(),
    nonce: oidc.randomNonce(),
  };
  const target = oidc.buildAuthorizationUrl(config, {
    redirect_uri: s.callback,
    response_type: "code",
    scope: "openid",
    state: pending.state,
    nonce: pending.nonce,
    code_challenge_method: "S256",
    code_challenge: await oidc.calculatePKCECodeChallenge(pending.verifier),
  });
  if (sessions.size >= 5000) return redirect(`${back}#login-error`);
  return store({ owner: s.owner, expires: Date.now() + 300000, pending }, target.href, 300);
}
async function complete(s: Settings, url: URL, p: Pending) {
  try {
    const result = await oidc.authorizationCodeGrant(await provider(s), url, {
      pkceCodeVerifier: p.verifier,
      expectedNonce: p.nonce,
      expectedState: p.state,
      idTokenExpected: true,
    });
    const subject = result.claims()?.sub;
    if (!subject) throw new Error("Benutzerkennung fehlt");
    return store(
      {
        owner: s.owner,
        expires: Date.now() + lifetime * 1000,
        binding: oidc.randomState(),
        subject,
      },
      p.back,
      lifetime,
    );
  } catch {
    return redirect(`${p.back}#login-error`);
  }
}
function callback(s: Settings, url: URL, key: string, session?: Session) {
  if (
    !session ||
    !("pending" in session) ||
    url.searchParams.get("state") !== session.pending.state
  )
    return response(400);
  sessions.delete(key);
  const p = session.pending;
  if (url.searchParams.has("error")) return redirect(`${p.back}#login-error`);
  return complete(s, url, p);
}
function localForm(headers: Headers, origin: string) {
  const source = headers.get("origin");
  if (source === origin) return true;
  // With Referrer-Policy: no-referrer, browser form navigations send Origin: null.
  return (
    source === "null" &&
    headers.get("sec-fetch-site") === "same-origin" &&
    headers.get("sec-fetch-mode") === "navigate" &&
    headers.get("sec-fetch-dest") === "document"
  );
}
async function action(request: Request, s: Settings, path: string, key: string) {
  if (request.method !== "POST" || !localForm(request.headers, s.origin)) return response(403);
  const length = request.headers.get("content-length");
  if (
    !request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded") ||
    !length ||
    !/^\d+$/.test(length) ||
    Number(length) > 8192
  )
    return response(400);
  const back = new URLSearchParams(await request.text()).get("back") ?? "/";
  const target = new URL(back, s.origin);
  if (target.origin !== s.origin || !/^\/(de|en)\//.test(target.pathname) || target.hash)
    return response(400);
  const local = target.pathname + target.search;
  sessions.delete(key);
  if (path === "/auth/logout") return redirect(local);
  try {
    return await start(s, local);
  } catch {
    return redirect(`${local}#login-error`);
  }
}
function currentSession(key: string, s: Settings) {
  const now = Date.now();
  for (const [k, v] of sessions) if (v.expires <= now) sessions.delete(k);
  const record = sessions.get(key);
  const session = record?.owner === s.owner ? record : undefined;
  return session;
}
function anonymousProfile(request: Request) {
  return response(request.method === "GET" ? 204 : 401);
}
function sessionStatus(session?: Session) {
  return response(session && "subject" in session ? 200 : 204);
}
async function handleAction(request: Request, s: Settings, path: string, key: string) {
  try {
    return await action(request, s, path, key);
  } catch {
    return response(400);
  }
}
export async function login(
  request: Request,
  id: string,
  host: string,
  areas: Readonly<Record<string, string>> = {},
) {
  const s = settings(id, host);
  if (!s) return response(404);
  const url = new URL(request.url);
  if (url.origin !== s.origin) return response(403);
  const key = request.headers.get("cookie")?.match(/(?:^|;\s*)__Host-portal=([\w-]+)/)?.[1] ?? "";
  const session = currentSession(key, s);
  if (url.pathname === "/auth/profile") {
    if (!process.env.PORTAL_PROFILE_DB) return response(404);
    if (!session || !("subject" in session)) return anonymousProfile(request);
    const { profileResponse } = await import("./profile.server");
    return profileResponse(
      request,
      { ...session, portal: id, issuer: s.issuer, origin: s.origin },
      areas,
      () => sessions.get(key) === session,
    );
  }
  if (url.pathname === "/auth/session" && request.method === "GET") return sessionStatus(session);
  if (url.pathname === "/auth/callback" && request.method === "GET")
    return callback(s, url, key, session);
  if (url.pathname === "/auth/login" || url.pathname === "/auth/logout")
    return handleAction(request, s, url.pathname, key);
  return response(404);
}
