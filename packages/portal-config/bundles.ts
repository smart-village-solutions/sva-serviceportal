import { lstatSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { digest } from "./images.ts";
export type Bundle = { config: Record<string, unknown>; assets: Record<string, string> };
export function json(path: string) {
  const info = lstatSync(path);
  if (!info.isFile() || info.size > 64 * 1024 * 1024) throw new Error("Unzulässige Datei");
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch {
    throw new Error(`JSON-Syntax prüfen in ${path.split("/").at(-1)}`);
  }
}
function folder(path: string) {
  if (!lstatSync(path).isDirectory()) throw new Error("Verzeichnis erwartet");
  return readdirSync(path).sort();
}
export function readPackages(dir: string): Bundle[] {
  return folder(dir).map((id) => {
    if (!/^[a-z][a-z0-9-]{0,62}$/.test(id)) throw new Error("Ungültiges Portalverzeichnis");
    const root = join(dir, id);
    const entries = folder(root);
    if (!entries.includes("portal.json")) throw new Error(`portal.json fehlt in ${id}`);
    const config = json(join(root, "portal.json"));
    if (config?.portalId !== id) throw new Error("Ordner und Portal-ID stimmen nicht überein");
    const assets: Record<string, string> = {};
    for (const file of entries) {
      if (file === "portal.json") continue;
      if (file === "assets") {
        readImages(root, file, assets);
        continue;
      }
      const key = file.slice(0, -5);
      if (
        !file.endsWith(".json") ||
        ![
          "presentation",
          "branding",
          "areas",
          "parents",
          "maps",
          "busCache",
          "analytics",
          "discovery",
          "seo",
          "footerLinks",
          "officeCoordinates",
          "navigation",
          "popularServiceIds",
          "help",
          "helpContact",
        ].includes(key) ||
        Object.hasOwn(config, key)
      )
        throw new Error(`Unbekannte oder doppelte Datei: ${file}`);
      config[key] = json(join(root, file));
    }
    return { config, assets };
  });
}

function readImages(root: string, file: string, assets: Record<string, string>) {
  const path = join(root, file);
  for (const name of folder(path)) {
    const src = join(path, name);
    const stat = lstatSync(src);
    if (
      !/^[A-Za-z0-9][A-Za-z0-9_-]*[.]png$/.test(name) ||
      !stat.isFile() ||
      stat.size > 5 * 1024 * 1024 ||
      Object.keys(assets).length >= 3
    )
      throw new Error("Unzulässiges Medium");
    assets[name] = readFileSync(src, "base64");
  }
}

export function snapshot(dir: string, key: string) {
  if (!/^[a-f0-9]{64}$/.test(key)) throw new Error("Ungültige Standkennung");
  const data: Bundle[] = json(join(dir, `${key}.json`));
  if (digest(JSON.stringify(data)) !== key) throw new Error("Gespeicherter Stand beschädigt");
  return data;
}
