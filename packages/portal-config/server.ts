import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import Ajv from "ajv/dist/2020.js";
import formats from "ajv-formats";
import schema from "../../contracts/v1/config.json" with { type: "json" };
import maps from "../../contracts/v1/maps.json" with { type: "json" };
import display from "../../contracts/v1/presentation.json" with { type: "json" };
import { geography } from "./geography.ts";
import { images } from "./images.ts";
import { presentation } from "./presentation.ts";
import preview from "./preview.json" with { type: "json" };
import labels from "./preview-areas.json" with { type: "json" };
import parents from "./preview-parents.json" with { type: "json" };

const ajv = new Ajv({ strict: true });
formats(ajv);
ajv.addSchema(maps).addSchema(display);
const defaults = {
  enabled: false,
  maxMiB: 16,
  areasSeconds: 86400,
  catalogSeconds: 21600,
  servicesSeconds: 21600,
  officesSeconds: 3600,
  responsibilitiesSeconds: 3600,
  formsSeconds: 3600,
  onlineSeconds: 3600,
  revalidateSeconds: 60,
  ifErrorSeconds: 900,
};
export const cacheDefaults = Object.freeze(defaults);
type Config = Pick<
  typeof preview,
  "portalId" | "domains" | "name" | "defaultAreaId" | "popularServiceIds"
> & {
  busCache?: Partial<typeof cacheDefaults>;
  version: number;
  areas?: Record<string, string>;
  parents?: Record<string, string>;
  maps?: unknown;
  presentation?: Partial<Record<"hero" | "logo" | "crest", string>>;
  feedbackEmail: string;
  feedbackEnabled?: boolean;
  seo?: { title?: typeof preview.name; description?: typeof preview.name };
  analytics?: { enabled: boolean; siteId?: number; endpoint?: string };
  helpContact?: Partial<typeof preview.helpContact>;
  discovery?: Partial<typeof preview.discovery>;
  footerLinks?: Partial<typeof preview.footerLinks>;
  officeCoordinates?: Record<string, { lat: number; lon: number }>;
  locationPolicy: "before-search" | "before-local-details";
  branding: Pick<typeof preview.branding, "header" | "footer">;
};
const valid = ajv.compile<Config>(schema);

function hostname(host: string | null | undefined) {
  const match = /^([a-z0-9.-]+)(?::(\d{1,5}))?$/i.exec(host ?? "");
  if (!match?.[1] || (match[2] && (Number(match[2]) < 1 || Number(match[2]) > 65535))) return;
  return match[1].toLowerCase();
}

function validateConfig(value: unknown): asserts value is Config {
  if (!valid(value))
    throw new Error(
      "Ungültige Portalkonfiguration: " +
        (valid.errors?.[0]?.instancePath || "/") +
        " " +
        valid.errors?.[0]?.keyword,
    );
}
function publicAnalytics(analytics: Config["analytics"]) {
  return analytics?.enabled && analytics.siteId && analytics.endpoint
    ? { siteId: analytics.siteId, endpoint: analytics.endpoint }
    : null;
}
function project(
  value: unknown,
  areaList: Record<string, unknown>,
  bundled: Record<string, string>,
  sample: boolean,
) {
  validateConfig(value);
  const { portalId, domains, defaultAreaId, branding, name, popularServiceIds } = value;
  const areas = readAreas(value, areaList);
  const areaParents: Record<string, string> = value.parents ?? (sample ? parents : {});
  validateTree(areaParents, areas, defaultAreaId);
  const { media, resolved } = images(value.presentation ?? {}, bundled);
  const layout = presentation(
    { ...value, presentation: value.presentation ? resolved : undefined },
    sample,
  );
  return {
    media,
    domains,
    portalId,
    busCache: Object.freeze({ ...cacheDefaults, ...value.busCache }),
    primaryDomain: domains[0] ?? "",
    discovery: value.discovery ?? {},
    officeCoordinates: new Map(Object.entries(value.officeCoordinates ?? {})),
    publicView: Object.freeze({
      helpContact: Object.freeze(value.helpContact ?? {}),
      footerLinks: Object.freeze(value.footerLinks ?? {}),
      locationPolicy: value.locationPolicy,
      name: name.de,
      localized: { name, header: branding.header, footer: branding.footer },
      portalId,
      version: value.version,
      feedback: value.feedbackEnabled ? { email: value.feedbackEmail } : undefined,
      presentation: layout,
      geography: geography(value.maps, areas, sample),
      seo: value.seo ?? {},
      analytics: publicAnalytics(value.analytics),
      areaParents: Object.freeze(areaParents),
      header: branding.header.de,
      footer: branding.footer.de,
      defaultAreaId,
      areas: Object.freeze(areas),
      popularServiceIds: Object.freeze([...popularServiceIds]),
    }),
  };
}

function reserve(keys: Set<string>, key: string, message: string) {
  if (keys.has(key)) throw new Error(message);
  keys.add(key);
}
export function createRegistry(
  values: unknown[],
  areaLists: Record<string, unknown> = {},
  assets: Record<string, string>[] = [],
  sample = false,
) {
  if (!values.length) throw new Error("Keine Portalkonfiguration");
  const byHost = new Map<string, ReturnType<typeof project>>();
  const ids = new Set<string>();
  const stats = new Set<string>();
  for (const [i, value] of values.entries()) {
    const portal = project(value, areaLists, assets[i] ?? {}, sample);
    reserve(ids, portal.portalId, "Doppelte Portal-ID");
    if (portal.publicView.analytics)
      reserve(stats, JSON.stringify(portal.publicView.analytics), "Doppelte Matomo-Zuordnung");
    for (const domain of portal.domains) {
      if (hostname(domain) !== domain || byHost.has(domain))
        throw new Error("Ungültige oder doppelte Domain");
      byHost.set(domain, portal);
    }
  }
  if (Object.keys(areaLists).some((id) => !ids.has(id)))
    throw new Error("Unbekannte Portal-ID in Gebietsliste");
  return (host: string | null | undefined) => {
    const name = hostname(host);
    const portal = name && byHost.get(name);
    if (!portal) return;
    const keyName = `PORTAL_BUS_KEY_${portal.portalId.toUpperCase().replaceAll("-", "_")}`;
    return {
      media: (path: string) => portal.media.get(path),
      busCache: portal.busCache,
      primaryDomain: portal.primaryDomain,
      discovery: portal.discovery,
      view: portal.publicView,
      keyName,
      officeCoordinate: (id: string) => portal.officeCoordinates.get(id),
    };
  };
}

export function loadRegistry(directory: string | undefined) {
  if (directory === undefined)
    return createRegistry(
      [{ ...preview, presentation: { hero: "havel.png" } }],
      { [preview.portalId]: labels },
      [
        {
          "havel.png": readFileSync(
            join(
              process.cwd(),
              process.cwd().endsWith("/apps/portal") ? "" : "apps/portal",
              "sample/havel.png",
            ),
            "base64",
          ),
        },
      ],
      true,
    );
  if (!directory.trim()) throw new Error("Konfigurationspfad fehlt");
  const entries = readdirSync(directory);
  const files = entries.filter((name) => name.endsWith(".json") && name !== "areas.json");
  const lists = entries.includes("areas.json")
    ? JSON.parse(readFileSync(join(directory, "areas.json"), "utf8"))
    : {};
  if (!lists || typeof lists !== "object" || Array.isArray(lists))
    throw new Error("Ungültige Gebietsliste");
  return createRegistry(
    files.map((name) => JSON.parse(readFileSync(join(directory, name), "utf8"))),
    lists,
  );
}

function readAreas(value: Config, areaList: Record<string, unknown>) {
  const { defaultAreaId, branding, portalId } = value;
  const areas: Record<string, string> = { [defaultAreaId]: branding.header.de };
  if (value.areas && Object.hasOwn(areaList, portalId)) throw new Error("Doppelte Gebietsliste");
  const extra = value.areas ?? areaList[portalId];
  if (value.areas || Object.hasOwn(areaList, portalId)) {
    if (!extra || typeof extra !== "object" || Array.isArray(extra))
      throw new Error("Ungültige Gebietsliste");
    for (const [id, label] of Object.entries(extra)) {
      if (!/^\d{1,20}$/.test(id) || typeof label !== "string" || !label.trim())
        throw new Error("Ungültiges Gebiet");
      areas[id] = label;
    }
  }
  return areas;
}

function validateTree(
  areaParents: Record<string, string>,
  areas: Record<string, string>,
  defaultAreaId: string,
) {
  for (const [id, parent] of Object.entries(areaParents)) {
    if (id === defaultAreaId || !Object.hasOwn(areas, id) || !Object.hasOwn(areas, parent))
      throw new Error("Unbekannte oder ungültige Gebietsbeziehung");
    const seen = new Set<string>();
    let next: string | undefined = id;
    while (next) {
      if (seen.has(next)) throw new Error("Zyklische Gebietsbeziehung");
      seen.add(next);
      next = areaParents[next];
    }
  }
}
