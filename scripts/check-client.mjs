import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

const base = "apps/portal/dist/client";
const files = (await readdir(base, { recursive: true })).filter((f) =>
  /\.(?:js|mjs|css|html|map)$/.test(f),
);
if (!files.some((f) => f.endsWith(".js"))) throw new Error("Client-Build fehlt");
for (const file of files) {
  const contents = await readFile(join(base, file), "utf8");
  if (
    [
      "PORTAL_BUS_KEY_",
      "PORTAL_OIDC_",
      "PORTAL_CONFIG_DIR",
      "BUS_BB_CONNECTOR_API_KEY",
      "bus-api.smart-village.app",
      "x-api-key",
      "x-federal-state",
    ].some((marker) => contents.toLowerCase().includes(marker.toLowerCase()))
  )
    throw new Error("Servercode im Browserpaket");
}
console.log("Browserpaket ohne BUS-Konfiguration");
