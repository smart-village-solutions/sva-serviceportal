import { createReadStream, readdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join } from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";

const {
  PORTAL_STATE_DIR,
  PORTAL_CONFIG_DIR,
  BUS_DATA_MODE,
  PORTAL_VERSION: version,
  PORTAL_REVISION: revision,
} = process.env;
if (
  !PORTAL_STATE_DIR ||
  PORTAL_CONFIG_DIR !== undefined ||
  !["live", "fixture"].includes(BUS_DATA_MODE)
)
  throw Error("Dateibetrieb oder Datenmodus fehlt");
if (BUS_DATA_MODE === "live") {
  const root = "/run/portal-keys";
  for (const key of readdirSync(root)) {
    if (!/^PORTAL_BUS_KEY_[A-Z][A-Z0-9_]*$/.test(key)) continue;
    process.env[key] = readFileSync(join(root, key), "utf8").trim();
  }
}
const { default: app } = await import("./dist/server/server.js");
const registry = () => globalThis[Symbol.for("portal.registry")]?.();
const client = fileURLToPath(new URL("./dist/client/", import.meta.url));
const mime = {
  ".css": "text/css",
  ".js": "text/javascript",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".txt": "text/plain",
  ".html": "text/html",
};
const files = new Map();
for (const path of readdirSync(client, { recursive: true })) {
  const type = mime[extname(path)];
  if (type && (path !== "beispiel.html" || BUS_DATA_MODE === "fixture"))
    files.set(`/${path}`, type);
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
function sendMetrics(res, ready) {
  const metrics = globalThis[Symbol.for("portal.metrics")];
  return metrics
    ? reply(
        res,
        200,
        `# TYPE portal_ready gauge\nportal_ready ${Number(ready)}\n${metrics()}`,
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
  if (req.url === "/metrics") return sendMetrics(res, ready);
  if (req.url !== "/readyz") return reply(res, 404);
  reply(
    res,
    availabilityStatus(ready),
    JSON.stringify({ ready, version, revision, portals }),
    "application/json",
  );
}

function serveFile(res, path, type) {
  res.writeHead(200, {
    "content-type": type,
    "cache-control": path.startsWith("/assets/")
      ? "public, max-age=31536000, immutable"
      : "no-cache",
  });
  return pipeline(createReadStream(join(client, path)), res);
}
function requestError(host, path) {
  if (!host || !/^\/(?!\/)/.test(path)) return 400;
  const active = registry();
  if (!active || stopping) return 503;
  if (!active(host)) return 421;
  return null;
}
async function serve(req, res) {
  const host = req.headers.host;
  const error = requestError(host, req.url);
  if (error)
    return reply(res, error, error === 503 ? "Das Portal ist vorübergehend nicht verfügbar." : "");
  const url = new URL(`https://${host}${req.url}`);

  if (["/readyz", "/healthz", "/metrics"].includes(url.pathname)) return reply(res, 404);
  if (!["GET", "HEAD", "POST"].includes(req.method)) return reply(res, 405);
  const type = files.get(url.pathname);
  if (type) return serveFile(res, url.pathname, type);
  return forward(req, res, url);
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
async function forward(req, res, url) {
  const abort = new AbortController();
  res.once("close", () => abort.abort());
  const request = new Request(url, {
    method: req.method,
    headers: forwardedHeaders(req.headers),
    body: req.method === "POST" ? Readable.toWeb(req) : undefined,
    duplex: "half",
    signal: abort.signal,
  });
  const result = await app.fetch(request);
  res.writeHead(result.status, Object.fromEntries(result.headers));
  if (result.body && req.method !== "HEAD") await pipeline(Readable.fromWeb(result.body), res);
  else res.end();
}
function listener(port, handle) {
  const server = createServer(
    { requestTimeout: 30000, headersTimeout: 10000 },
    async (req, res) => {
      try {
        await handle(req, res);
      } catch {
        if (!res.headersSent) reply(res, 500, "Interner Fehler");
        else res.destroy();
      }
    },
  );
  server.listen(port, "0.0.0.0");
  return server;
}
const main = listener(3000, serve);
const admin = listener(9090, control);
function stop() {
  stopping = true;
  main.close(() => admin.close(() => process.exit(0)));
  setTimeout(() => process.exit(1), 25000).unref();
}
process.once("SIGTERM", stop);
process.once("SIGINT", stop);
