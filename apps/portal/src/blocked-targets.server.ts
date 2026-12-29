import { readFileSync } from "node:fs";
import { z } from "zod";

// Betriebsdatei außerhalb des Konfigurationsverzeichnisses. Keine Netzabfragen.
function normalize(raw: string) {
  const url = new URL(raw);
  if (!["https:", "http:", "mailto:", "tel:"].includes(url.protocol))
    throw new Error("Unzulässiges Ziel");
  url.hash = "";
  return url.href;
}
const schema = z.record(
  z.string().regex(/^[a-z][a-z0-9-]{0,62}$/),
  z.array(z.string().transform(normalize)),
);
export function blockedTargets(portalId: string, file = process.env.PORTAL_BLOCKLIST_FILE) {
  if (file === undefined) return (_url: string) => false;
  try {
    const entries = schema.parse(JSON.parse(readFileSync(file, "utf8")));
    const urls = new Set(Object.hasOwn(entries, portalId) ? entries[portalId] : []);
    return (value: string) => Boolean(value) && urls.has(normalize(value));
  } catch {
    console.error("Notfallsperre nicht lesbar. Externe BUS-Ziele bleiben deaktiviert.");
    // Der unabhängig konfigurierte Portal-Kontakt bleibt erreichbar.
    return (value: string) => Boolean(value);
  }
}
