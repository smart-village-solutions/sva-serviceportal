import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
// Nur für Playwright. Die produktive Anwendung importiert diesen Einstieg nie.
import { preview } from "vite";
import demo from "../../contracts/v1/examples/local.json" with { type: "json" };
import previewConfig from "../../packages/portal-config/preview.json" with { type: "json" };
import areas from "../../packages/portal-config/preview-areas.json" with { type: "json" };
import geometry from "../../packages/portal-config/preview-geometry.json" with { type: "json" };
import parents from "../../packages/portal-config/preview-parents.json" with { type: "json" };
import { activate } from "../../packages/portal-config/state.ts";
import { startBus, testKey } from "../../tests/bus-http.ts";

// Die Testvorschau muss bei einem Suchtext in stdout oder stderr abbrechen.
for (const stream of [process.stdout, process.stderr]) {
  const write = stream.write.bind(stream);
  let tail = "";
  stream.write = (chunk, ...args) => {
    const combined = tail + String(chunk);
    if (combined.includes("probe-share-")) {
      write("Suchtext im Portalprotokoll erkannt\n");
      process.exit(1);
    }
    tail = combined.slice(-20);
    return write(chunk, ...args);
  };
}
process.env.PORTAL_OFFICE_MAPS = "off";
const { origin, close } = await startBus("normal", !process.argv.includes("--multi"));
process.env.BUS_DATA_MODE = "live";
const multi = process.argv.includes("--multi");
// Der Einzelbetrieb prüft die tatsächliche Linkbildung mit abgefangener Navigation.
process.env.PORTAL_TEST_PREVIEW = multi ? "1" : "0";
delete process.env.PORTAL_STATE_DIR;
delete process.env.PORTAL_CONFIG_DIR;
delete process.env.PORTAL_BLOCKLIST_FILE;
process.env.BUS_BB_CONNECTOR_API_KEY = testKey;
process.env.PORTAL_BUS_KEY_HAVELLAND = testKey;
process.env.PORTAL_BUS_KEY_STRICT = testKey;
if (multi) {
  const dir = mkdtempSync(join(tmpdir(), "portal-preview-"));
  process.on("exit", () => rmSync(dir, { recursive: true, force: true }));
  process.env.PORTAL_BLOCKLIST_FILE = join(dir, "test.blocklist");
  writeFileSync(
    process.env.PORTAL_BLOCKLIST_FILE,
    JSON.stringify({
      strict: ["https://serviceportal.gemeinsamonline.de/Onlinedienste/Service/Entry/WOGEMIZUEA"],
    }),
  );
  const files = {
    a: {
      ...previewConfig,
      areas,
      parents,
      presentation: {
        neurabot: { name: "Theo", id: "11111111-2222-4333-8444-555555555555" },
        hero: "havel.png",
        region: { de: "Havelland", en: "Havelland" },
      },
      maps: { ...previewConfig.maps, geometry },
    },
    strict: {
      ...previewConfig,
      areas,
      parents,
      portalId: "strict",
      domains: ["strict.localhost"],
      locationPolicy: "before-search",
    },
    b: { ...demo, domains: ["b.localhost"], popularServiceIds: [] },
  };
  const source = join(dir, "input");
  for (const value of Object.values(files)) {
    const root = join(source, value.portalId);
    mkdirSync(root, { recursive: true });
    writeFileSync(join(root, "portal.json"), JSON.stringify(value));
    if (value.portalId === "havelland") {
      mkdirSync(join(root, "assets"));
      copyFileSync("sample/havel.png", join(root, "assets", "havel.png"));
    }
  }
  process.env.PORTAL_STATE_DIR = join(dir, "state");
  activate(process.env.PORTAL_STATE_DIR, source);
  process.env.PORTAL_BUS_KEY_DEMO = "demo-http-only";
}
const recovered = new Set();
const original = globalThis.fetch;
function simulateTimeout(url) {
  const area = url.searchParams.get("areaId");
  if (!["10578", "10608"].includes(area)) return false;
  const service = url.searchParams.get("pstId");
  const office = service === "101688305" && url.pathname.endsWith("/ou/findByCompetence");
  const forms = service === "99009" && url.pathname.endsWith("/form/find");
  const key = `${area}:${service}`;
  if ((!office && !forms) || recovered.has(key)) return false;
  recovered.add(key);
  return true;
}
function proxyBus(url, init) {
  const headers = new Headers(init?.headers);
  const isDemo = url.searchParams.get("areaId") === "901";
  if (headers.get("x-api-key") !== (isDemo ? "demo-http-only" : testKey))
    throw Error("Falscher Testzugang");
  if (simulateTimeout(url)) return Promise.reject(new DOMException("Test", "TimeoutError"));
  headers.set("x-api-key", testKey);
  return original(origin + url.pathname + url.search, { ...init, headers, redirect: "error" });
}
globalThis.fetch = (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input);
  if (url.origin === "https://bus-api.smart-village.app" && url.pathname.startsWith("/api/v1/"))
    return proxyBus(url, init);
  if (url.hostname !== "127.0.0.1") throw Error("Externer Abruf im Test gesperrt");
  return original(input, init);
};
try {
  const app = await preview({
    preview: {
      host: "127.0.0.1",
      port: multi ? 4193 : process.argv.includes("--profiles") ? 4195 : 4194,
      strictPort: true,
    },
  });
  app.httpServer.once("close", close);
} catch (error) {
  close();
  throw error;
}
