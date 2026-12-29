import { copyFileSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import demo from "../contracts/v1/examples/local.json" with { type: "json" };
import { json } from "../packages/portal-config/bundles.ts";
import presentation from "../packages/portal-config/havelland-presentation.json" with {
  type: "json",
};
import sample from "../packages/portal-config/preview.json" with { type: "json" };
import areas from "../packages/portal-config/preview-areas.json" with { type: "json" };
import geometry from "../packages/portal-config/preview-geometry.json" with { type: "json" };
import parents from "../packages/portal-config/preview-parents.json" with { type: "json" };
import { activate, check, status } from "../packages/portal-config/state.ts";

function generate(dir: string, id: string, files: Record<string, unknown>) {
  if (!/^[a-z][a-z0-9-]{0,62}$/.test(id)) throw Error("Ungültige Portal-ID");
  const root = join(dir, id);
  mkdirSync(root);
  for (const [name, value] of Object.entries(files))
    writeFileSync(join(root, `${name}.json`), `${JSON.stringify(value, null, 2)}\n`, {
      flag: "wx",
    });
  return root;
}

function generateHavelland(dir: string) {
  const root = generate(dir, sample.portalId, {
    portal: {
      ...sample,
      feedbackEnabled: false,
      help: { de: "Hilfe und Kontakt", en: "Help and contact" },
    },
    areas,
    parents,
    presentation,
    maps: { service: "mapstick", style: "standard", zoom: 15.6, geometry },
  });
  mkdirSync(join(root, "assets"));
  copyFileSync("apps/portal/sample/havel.png", join(root, "assets", "havel.png"));
}
function generateSample(dir: string) {
  const name = { de: "Serviceportal Musterstadt", en: "Musterstadt Service Portal" };
  generate(dir, "musterstadt", {
    portal: {
      ...demo,
      portalId: "musterstadt",
      domains: ["musterstadt.localhost"],
      name,
      branding: {
        ...demo.branding,
        header: { de: "Musterstadt", en: "Musterstadt" },
        footer: name,
      },
      popularServiceIds: [],
      officeCoordinates: {},
    },
    areas: { "901": "Musterstadt" },
    presentation: {
      features: { location: false, map: false },
      headline: { de: "Willkommen in Musterstadt", en: "Welcome to Musterstadt" },
    },
  });
}
function migrate(dir: string, source: string) {
  const entries = readdirSync(source);
  const lists = entries.includes("areas.json") ? json(join(source, "areas.json")) : {};
  const ids = new Set<string>();
  for (const name of entries.filter((n) => n.endsWith(".json") && n !== "areas.json")) {
    const portal = json(join(source, name));
    const id = portal.portalId;
    ids.add(id);
    generate(dir, id, { portal, ...(Object.hasOwn(lists, id) ? { areas: lists[id] } : {}) });
  }
  if (Object.keys(lists).some((id) => !ids.has(id)))
    throw Error("Unbekannte Portal-ID in Gebietsliste");
}
function init(dir: string, source: string) {
  mkdirSync(dir, { recursive: true });
  if (source === "havelland") return generateHavelland(dir);
  if (source === "musterstadt") return generateSample(dir);
  migrate(dir, source);
}
try {
  const [command, source, out] = process.argv.slice(2);
  const dir = process.env.PORTAL_STATE_DIR;
  if ((command === "init" || command === "migrate") && source && out) {
    if (command === "init" && !["havelland", "musterstadt"].includes(source))
      throw Error("Beispiel unbekannt");
    init(out, source);
    check(out);
    console.log("Pakete angelegt und geprüft.");
  } else if (command === "check" && source) {
    console.log(check(source).length, "Pakete gültig.");
  } else if (
    dir?.trim() &&
    ((command === "activate" && source) ||
      ((command === "rollback" || command === "status") && !source))
  ) {
    if (command !== "status") activate(dir, source);
    console.table(status(dir));
  } else
    throw Error(
      "init havelland|musterstadt ZIEL, migrate ALT ZIEL, check QUELLE, mit PORTAL_STATE_DIR: activate QUELLE, rollback oder status",
    );
} catch (e) {
  console.error(
    e instanceof Error && e.constructor === Error && !("code" in e)
      ? e.message
      : "Dateien, Verzeichnis, Zugriffsrechte und Aktivierungssperre prüfen.",
  );
  process.exitCode = 1;
}
