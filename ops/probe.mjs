import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import {
  chmodSync,
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { request } from "node:https";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { chromium } from "@playwright/test";
import { activate } from "../packages/portal-config/state.ts";

import {
  assertBlockedHeaders,
  assertDocumentHeaders,
  assertRateLimit,
} from "../scripts/probe-headers.mjs";

const docker = process.platform === "darwin" ? "/usr/local/bin/docker" : "/usr/bin/docker";
const openssl = process.platform === "darwin" ? "/opt/homebrew/bin/openssl" : "/usr/bin/openssl";
const dir = mkdtempSync(join(tmpdir(), "portal-e-"));
const run = `test-${randomUUID().slice(0, 12)}`;
const root = join(dir, "data");
const env = {
  ...process.env,
  COMPOSE_PROJECT_NAME: run,
  DATA_DIR: root,
  HTTPS_BIND: "127.0.0.1",
  ADMIN_PORT: "0",
  HTTPS_PORT: "0",
  BUS_DATA_MODE: "fixture",
  PORTAL_OFFICE_MAPS: "off",
};
function compose(...args) {
  return execFileSync(
    docker,
    ["compose", "-p", run, "-f", "ops/compose.yaml", "-f", "ops/probe-edge.yaml", ...args],
    {
      env,
      encoding: "utf8",
      timeout: 120000,
    },
  ).trim();
}
const port = (service, internal) => Number(compose("port", service, internal).split(":").at(-1));
const state = join(root, "state");
function prepare() {
  for (const folder of ["policy", "secrets", "tls", "monitor"])
    mkdirSync(join(root, folder), { recursive: true });
  writeFileSync(join(root, "policy/blocklist.json"), "{}");
  const tls = join(root, "tls");
  execFileSync(
    openssl,
    [
      "req",
      "-x509",
      "-newkey",
      "rsa:2048",
      "-nodes",
      "-days",
      "1",
      "-subj",
      "/CN=localhost",
      "-addext",
      "subjectAltName=DNS:localhost,DNS:musterstadt.localhost,DNS:unknown.localhost",
      "-keyout",
      "privkey.pem",
      "-out",
      "fullchain.pem",
    ],
    { cwd: tls, stdio: "pipe" },
  );
  // Testschlüssel im privaten temporären Ordner ohne echte Zugangsdaten.
  chmodSync(join(tls, "privkey.pem"), 0o644);
  const source = join(dir, "source");
  for (const name of ["havelland", "musterstadt"])
    execFileSync(process.execPath, ["scripts/portal-config.ts", "init", name, source]);
  activate(state, source);
  for (const name of readdirSync(state)) chmodSync(join(state, name), 0o444);
  chmodSync(state, 0o755);
}
function get(path, host = "localhost", headers = {}) {
  return new Promise((resolve, reject) => {
    const start = performance.now();
    const req = request(
      {
        hostname: "127.0.0.1",
        servername: host,
        port: httpsPort,
        ca: readFileSync(join(root, "tls/fullchain.pem")),
        headers: { host, ...headers },
        path,
        signal: AbortSignal.timeout(15000),
      },
      (r) => {
        let body = "";
        r.setEncoding("utf8");
        r.on("data", (b) => {
          body += b;
        });
        r.on("end", () =>
          resolve({ code: r.statusCode, headers: r.headers, body, ms: performance.now() - start }),
        );
      },
    );
    req.once("error", reject);
    req.end();
  });
}
let httpsPort, admin;
async function up() {
  compose("up", "-d");
  httpsPort = port("proxy", "8443");
  admin = `http://127.0.0.1:${port("portal", "9090")}`;
  for (let i = 0; i < 60; i++) {
    const response = await fetch(`${admin}/readyz`, { signal: AbortSignal.timeout(1500) }).catch(
      () => null,
    );
    if (response?.ok) {
      const data = await response.json();
      assert.equal(data.portals.length, 2);
      console.log("Bereit", data.version, data.revision);
      return;
    }
    await delay(400);
  }
  throw new Error("Keine Bereitschaft");
}
async function basic() {
  compose(
    "exec",
    "-T",
    "portal",
    "node",
    "--input-type=module",
    "-e",
    "await import('./scripts/sync-areas.ts')",
  );

  assert.equal((await fetch(`${admin}/healthz`)).status, 200);
  for (const path of ["/readyz", "/healthz", "/metrics"]) {
    const blocked = await get(path);
    assert.equal(blocked.code, 404);
    assertBlockedHeaders(blocked.headers);
  }
  const baseline = await (await fetch(`${admin}/metrics`)).text();
  for (const portal of ["havelland", "musterstadt"]) {
    assert.ok(
      baseline.includes(
        `portal_bus_attempts_total{portal="${portal}",status="429",outcome="http_error"} 0\n`,
      ),
      "429-Basiswert vor dem ersten Seitenaufruf fehlt",
    );
  }
  assert.equal((await get("/", "unknown.localhost")).code, 421);
  const a = await get("/de/", "localhost", { "X-Forwarded-Host": "musterstadt.localhost" });
  assert.equal(a.code, 200);
  assert.ok(a.body.includes("Serviceportal Havelland"));
  assertDocumentHeaders(a.headers);
  const b = await get("/de/", "musterstadt.localhost");
  assert.equal(b.code, 200);
  assert.ok(b.body.includes("Musterstadt") && !/havelland|havel\.png/i.test(b.body));
  assert.equal((await get("/?q=probe-privat-791")).code, 200);
}
async function search() {
  const browser = await chromium.launch();
  try {
    // Separat verifiziert get() die Zertifikatskette des selbstsignierten Testziels.
    const page = await browser.newPage({ ignoreHTTPSErrors: true });
    await page.route("**/*", (route) =>
      new URL(route.request().url()).hostname === "localhost" ? route.continue() : route.abort(),
    );
    await page.goto(`https://localhost:${httpsPort}/?area=10577`);
    const field = page.getByLabel("Ihr Anliegen");
    await field.fill("Wohngeld");
    await field.press("Enter");
    await page
      .getByRole("link", { name: /Wohngeld erstmalig/ })
      .first()
      .click({ timeout: 8000 });
    await page.locator("#stelle").waitFor({ timeout: 8000 });
  } finally {
    await browser.close();
  }
}
async function load() {
  const stress = process.argv.includes("--extended");
  const parallel = stress ? 12 : 4;
  const repeats = stress ? 40 : 8;
  console.log("Parallele Anfragen", parallel);
  for (const [name, path, required] of [
    ["Suche", "/de/suche/", "Such"],
    ["Leistung", "/?service=101688305", "Wohngeld"],
    ["Zuständigkeit", "/?area=10577&service=101688305", "Rathenow"],
  ]) {
    const samples = [];
    await Promise.all(
      Array.from({ length: parallel }, async () => {
        for (let i = 0; i < repeats; i++) {
          const r = await get(path);
          assert.ok(r.code === 200 && r.body.includes(required), `${name} HTTP ${r.code}`);
          samples.push(r.ms);
        }
      }),
    );
    samples.sort((a, b) => a - b);
    const p95 = Math.ceil(samples[Math.ceil(0.95 * samples.length) - 1]);
    console.log(name, "Anfragen", samples.length, "Fehler 0, p95 ms", p95);
    assert.ok(p95 < 5000, "Lokale Regressionsschwelle");
  }
  const stats = await (await fetch(`${admin}/metrics`)).text();
  assert.ok(stats.includes('portal="havelland"') && stats.includes('portal="musterstadt"'));
  assert.ok(!stats.includes("probe-privat-791"));
  console.log(
    stats
      .split("\n")
      .filter((l) => l.includes("_count{"))
      .slice(0, 6)
      .join("\n"),
  );
  assert.ok(!compose("logs").includes("probe-privat-791"));
}
async function recover() {
  const copy = join(dir, "sicherung");
  cpSync(state, copy, { recursive: true });
  compose("down");
  const start = performance.now();
  rmSync(state, { recursive: true });
  cpSync(copy, state, { recursive: true });
  await up();
  await basic();
  console.log("Wiederanlauf beider Portale ms", Math.ceil(performance.now() - start));
}
try {
  prepare();
  await up();
  await basic();
  const endpoint = `http://127.0.0.1:${port("edge-probe", 8080)}/de/hilfe/`;
  await assertRateLimit(() =>
    fetch(endpoint, { signal: AbortSignal.timeout(8000), redirect: "error" }),
  );
  await search();
  await load();
  await recover();
} catch (error) {
  console.error(compose("ps", "-a"));
  console.error(compose("logs", "--tail", "10").slice(-1300));
  throw error;
} finally {
  compose("down");
  rmSync(dir, { recursive: true, force: true });
}
