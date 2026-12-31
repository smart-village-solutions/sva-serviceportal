import { createReadStream, readdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";
import { createGzip, gzipSync } from "node:zlib";
import Negotiator from "negotiator";

const {
  PORTAL_STATE_DIR,
  PORTAL_CONFIG_DIR,
  BUS_DATA_MODE,
  PORTAL_VERSION: version,
  PORTAL_REVISION: revision,
} = process.env;
const registry = () => globalThis[Symbol.for("portal.registry")]?.();

const mime = {
  ".css": "text/css",
  ".js": "text/javascript",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ico": "image/x-icon",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".txt": "text/plain",
  ".html": "text/html",
};
function indexFiles(client) {
  const files = new Map();
  for (const path of readdirSync(client, { recursive: true })) {
    const type = mime[extname(path)];
    if (type && (path !== "beispiel.html" || BUS_DATA_MODE === "fixture"))
      files.set(`/${path}`, {
        filename: join(client, path),
        gzip: /[.](css|js|svg)$/.test(path)
          ? gzipSync(readFileSync(join(client, path)))
          : undefined,
        type,
        immutable: path.startsWith("assets/"),
      });
  }
  const marker = files.get("/images/location.svg");
  if (marker && !files.has("/favicon.ico")) files.set("/favicon.ico", marker);
  return files;
}
let stopping = false;
function reply(res, status, body = "", type = "text/plain; charset=utf-8") {
  res.writeHead(status, { "content-type": type, "cache-control": "no-store" });
  res.end(body);
}

function readiness() {
  const active = registry();
  const portals = active?.portals ?? [];
  const ready =
    !stopping &&
    portals.length > 0 &&
    portals.every(
      (p) => BUS_DATA_MODE === "fixture" || Boolean(process.env[active(p.domains[0]).keyName]),
    );
  return { portals, ready };
}
function sendMetrics(res, ready, portals) {
  const metrics = globalThis[Symbol.for("portal.metrics")];
  return metrics
    ? reply(
        res,
        200,
        `# TYPE portal_ready gauge\nportal_ready ${Number(ready)}\n${metrics(portals.map((p) => p.portalId))}`,
        "text/plain; version=0.0.4; charset=utf-8",
      )
    : reply(res, 503);
}
function availabilityStatus(available) {
  return available ? 200 : 503;
}
function control(req, res) {
  if (req.method !== "GET") return reply(res, 405);
  if (req.url === "/healthz") return reply(res, availabilityStatus(!stopping), "ok");
  const { portals, ready } = readiness();
  if (req.url === "/metrics") return sendMetrics(res, ready, portals);
  if (req.url !== "/readyz") return reply(res, 404);
  reply(
    res,
    availabilityStatus(ready),
    JSON.stringify({ ready, version, revision, portals }),
    "application/json",
  );
}

function negotiate(req, headers) {
  headers.append("Vary", "Accept-Encoding");
  if (new Negotiator(req).encoding(["gzip", "identity"]) !== "gzip") return false;
  headers.set("Content-Encoding", "gzip");
  headers.delete("Content-Length");
  return true;
}

function serveFile(req, res, { filename, type, immutable, gzip }) {
  const headers = new Headers({
    "content-type": type,
    "cache-control": immutable ? "public, max-age=31536000, immutable" : "no-cache",
  });
  const compressed = gzip && negotiate(req, headers);
  res.writeHead(200, Object.fromEntries(headers));
  if (req.method === "HEAD") return res.end();
  if (compressed) return res.end(gzip);
  return pipeline(createReadStream(filename), res);
}
function requestError(host, path) {
  if (!host || !/^\/(?!\/)/.test(path)) return 400;
  const active = registry();
  if (!active || stopping) return 503;
  if (!active(host)) return 421;
  return null;
}
async function serve(req, res, files, app) {
  const host = req.headers.host;
  const error = requestError(host, req.url);
  if (error)
    return reply(res, error, error === 503 ? "Das Portal ist vorübergehend nicht verfügbar." : "");
  const url = new URL(`https://${host}${req.url}`);

  if (["/readyz", "/healthz", "/metrics"].includes(url.pathname)) return reply(res, 404);
  if (!["GET", "HEAD", "POST"].includes(req.method)) return reply(res, 405);
  const file = files.get(url.pathname);
  if (file) return serveFile(req, res, file);
  return forward(req, res, url, app);
}
function forwardedHeaders(input) {
  const headers = new Headers();
  for (const [name, value] of Object.entries(input))
    if (
      typeof value === "string" &&
      !/^(connection|forwarded|x-forwarded-.*|transfer-encoding|cookie|authorization)$/i.test(name)
    )
      headers.set(name, value);
  return headers;
}
function publicDocument(req, url, result) {
  return (
    ["GET", "HEAD"].includes(req.method) &&
    result.status === 200 &&
    !url.pathname.startsWith("/auth/") &&
    !result.headers.has("set-cookie") &&
    !result.headers.has("content-encoding") &&
    result.headers.get("content-type")?.startsWith("text/html")
  );
}

async function forward(req, res, url, app) {
  const abort = new AbortController();
  res.once("close", () => abort.abort());
  const headers = forwardedHeaders(req.headers);
  if (url.pathname.startsWith("/auth/")) {
    const session = req.headers.cookie?.match(/(?:^|;\s*)(__Host-portal=[\w-]+)/)?.[1];
    if (session) headers.set("cookie", session);
  }
  const request = new Request(url, {
    method: req.method,
    headers,
    body: req.method === "POST" ? Readable.toWeb(req) : undefined,
    duplex: "half",
    signal: abort.signal,
  });
  const result = await app.fetch(request);
  const outgoing = new Headers(result.headers);
  const compress = publicDocument(req, url, result) && negotiate(req, outgoing);
  res.writeHead(result.status, Object.fromEntries(outgoing));
  if (!result.body || req.method === "HEAD") return res.end();
  const stream = Readable.fromWeb(result.body);
  if (compress) await pipeline(stream, createGzip(), res);
  else await pipeline(stream, res);
}
function listener(handle) {
  return createServer({ requestTimeout: 30000, headersTimeout: 10000 }, async (req, res) => {
    try {
      await handle(req, res);
    } catch {
      if (!res.headersSent) reply(res, 500, "Interner Fehler");
      else res.destroy();
    }
  });
}
export function createServers(client, app) {
  const files = indexFiles(client);
  return { main: listener((req, res) => serve(req, res, files, app)), admin: listener(control) };
}
export function loadLoginFile(root) {
  const name = "portal-login.env";
  if (!readdirSync(root).includes(name)) return;
  const config = parseEnv(readFileSync(join(root, name), "utf8"));
  for (const key of [
    "PORTAL",
    "ISSUER",
    "CLIENT_ID",
    "CLIENT_SECRET",
    "REDIRECT_URI",
    "LABEL",
    "REGISTRATION",
  ]) {
    const field = `PORTAL_OIDC_${key}`;
    process.env[field] = config[field] ?? "";
  }
}
if (import.meta.main) {
  if (
    !PORTAL_STATE_DIR ||
    PORTAL_CONFIG_DIR !== undefined ||
    !["live", "fixture"].includes(BUS_DATA_MODE)
  )
    throw new Error("Dateibetrieb oder Datenmodus fehlt");
  if (BUS_DATA_MODE === "live") {
    const root = "/run/portal-keys";
    loadLoginFile(root);
    for (const key of readdirSync(root)) {
      if (!/^PORTAL_BUS_KEY_[A-Z][A-Z0-9_]*$/.test(key)) continue;
      process.env[key] = readFileSync(join(root, key), "utf8").trim();
    }
  }
  const { default: app } = await import(new URL("./dist/server/server.js", import.meta.url).href);
  const { main, admin } = createServers(
    fileURLToPath(new URL("./dist/client/", import.meta.url)),
    app,
  );
  main.listen(3000, "0.0.0.0");
  admin.listen(9090, "0.0.0.0");
  function stop() {
    stopping = true;
    main.close(() => admin.close(() => process.exit(0)));
    setTimeout(() => process.exit(1), 25000).unref();
  }
  process.once("SIGTERM", stop);
  process.once("SIGINT", stop);
}
