import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const pages = [
  "start",
  "suche",
  "az",
  "karte",
  "orte",
  "behoerden",
  "hilfe",
  "konto",
  "privat",
  "unternehmen",
  "impressum",
  "datenschutz",
  "barrierefreiheit",
] as const;
export type Page = (typeof pages)[number];
const optionalId = z
  .string()
  .regex(/^\d{1,20}$/)
  .optional()
  .catch(undefined);
const schema = z.object({
  publicPath: z.string().max(300).optional().catch(undefined),
  area: z.string().max(20).optional().catch(""),
  office: optionalId,
  topic: optionalId,
  service: optionalId,
  page: z.enum(pages).optional().catch(undefined),
  lang: z.literal("en").optional().catch(undefined),
  letter: z
    .string()
    .regex(/^[A-Z]$/)
    .optional()
    .catch(undefined),
  offset: z
    .string()
    .regex(/^[1-9]\d{0,5}$/)
    .optional()
    .catch(undefined),
  ref: z.string().uuid().optional().catch(undefined),
});
export type Params = z.infer<typeof schema>;
export const parseSearch = (values: Record<string, unknown>) => schema.parse(values);
let recent: { id: string; text: string; pages: Map<string, Map<number, string[]>> } | undefined;
export function remember(text: string) {
  recent = { id: crypto.randomUUID(), text, pages: new Map() };
  return recent.id;
}
export function recall(ref?: string) {
  return recent && recent.id === ref ? recent.text : "";
}
export const findInitials = createServerFn({ method: "POST" })
  .validator(
    z.object({
      letter: z.string().regex(/^[A-ZÄÖÜ]$/),
      area: z.string().regex(/^\d{1,20}$/),
      language: z.enum(["de", "en"]),
    }),
  )
  .handler(async ({ data }) => {
    const { requestPortal } = await import("./registry.server");
    const { view, connect } = requestPortal();
    if (!searchAreaAllowed(view, data.area)) return [];
    try {
      const result = await connect().initials(data.letter, data.area, data.language);
      return [...new Set(result.items.map((x) => x.name).filter((name) => name.length <= 120))];
    } catch {
      return [];
    }
  });
export const findAreas = createServerFn({ method: "POST" })
  .validator(z.object({ q: z.string().trim().min(1).max(120) }))
  .handler(async ({ data }) => {
    const { requestPortal } = await import("./registry.server");
    const { view, connect } = requestPortal();
    try {
      const response = await connect("area-search").areas(data.q, 0, 500);
      const items = response.items
        .filter((x) => Object.hasOwn(view.areas, x.id))
        .map((x) => ({
          id: x.id,
          name: x.name,
          kind: areaLabel(x.areaType),
          parent: areaLabel(x.parent),
        }));
      return { items, truncated: response.total > response.items.length };
    } catch {
      return null;
    }
  });
function areaLabel(value: unknown) {
  return z.object({ name: z.string() }).safeParse(value).data?.name ?? "";
}
type View = ReturnType<typeof import("./registry.server").requestPortal>["view"];
export function availablePage(view: View, page?: Page) {
  const { features } = view.presentation;
  switch (page) {
    case "konto":
      return view.profileName !== undefined;
    case "karte":
      return features.map;
    case "orte":
      return features.location;
    case "behoerden":
      return features.offices;
    case "privat":
    case "unternehmen":
      return features.topics;
    default:
      return true;
  }
}
type Bus = ReturnType<typeof import("@sva/bus/server").configuredBus>;
function searchAreaAllowed(view: View, area: string) {
  return (
    Object.hasOwn(view.areas, area) &&
    (view.locationPolicy !== "before-search" || area !== view.defaultAreaId)
  );
}
function requiresLocation(view: View, area: string, data: Params & { q: string }) {
  return (
    view.locationPolicy === "before-search" &&
    area === view.defaultAreaId &&
    Boolean(
      data.q ||
        data.service ||
        ["az", "privat", "unternehmen", "suche", "start"].includes(data.page ?? "start"),
    )
  );
}
async function serviceDetail(
  bus: Bus,
  view: View,
  area: string,
  id: string,
  fixture: boolean,
  english: boolean,
) {
  const { readService } = await import("./registry.server");
  const read = (target: string) =>
    readService(
      bus,
      id,
      target,
      target !== view.defaultAreaId || !view.presentation.features.location,
      fixture,
      hierarchy(view, target),
      english,
    );
  const parent = view.areaParents[area];
  const compare =
    parent && view.areas[area]?.endsWith(")") && !view.areas[parent]?.startsWith("Amt ");
  const [detail, other] = await Promise.all([
    read(area),
    compare ? read(parent).catch(() => null) : null,
  ]);
  const canonicalArea = parent && other && identical(detail, other) ? parent : area;
  return { canonicalArea, ...detail };
}
async function searchServices(bus: Bus, area: string, data: Params & { q: string }) {
  const offset = Number(data.offset ?? 0);
  const response = await bus.search(data.q, area, offset, 20, data.lang);
  return {
    total: response.total,
    items: [...new Map(response.items.map((item) => [item.id, item])).values()],
    offset,
    received: response.items.length,
  };
}
function availableRequest(view: View, area: string, page?: Page) {
  return (
    availablePage(view, page) &&
    (view.presentation.features.location || area === view.defaultAreaId)
  );
}
const queryPortal = createServerFn({ method: "POST" })
  .validator(schema.extend({ q: z.string().trim().max(120) }))
  .handler(async ({ data }) => {
    const { requestPortal } = await import("./registry.server");
    const { view, fixture, connect, origin, indexable } = requestPortal();
    const { waitTime, missingService } = await import("./registry.server");
    const area = data.area ?? view.defaultAreaId;
    const context = { view, area, fixture, origin, indexable };
    if (!availableRequest(view, area, data.page))
      return { ...context, type: "failure", missing: true, wait: 0, attempt: Date.now() } as const;
    if (!Object.hasOwn(view.areas, area)) return { ...context, type: "invalid-area" } as const;
    try {
      const bus = connect();
      if (requiresLocation(view, area, data)) return { ...context, type: "required" } as const;
      if (data.service) {
        const detail = await serviceDetail(
          bus,
          view,
          area,
          data.service,
          fixture,
          data.lang === "en",
        );
        return { ...context, type: "detail", ...detail } as const;
      }
      if (data.q) {
        const list = await searchServices(bus, area, data);
        return { ...context, type: "results", list } as const;
      }
      const directory = await getDirectory(bus, area, data, view);
      return { ...context, type: "page", ...directory } as const;
    } catch (err) {
      return {
        ...context,
        type: "failure",
        missing: missingService(err),
        wait: waitTime(err),
        attempt: Date.now(),
      } as const;
    }
  });
type Information = Awaited<ReturnType<typeof import("./registry.server").readService>>;
function identical(a: Information, b: Information) {
  if (a.officePart.failure || b.officePart.failure || a.formPart.failure || b.formPart.failure)
    return false;
  const stable = (info: Information) =>
    JSON.stringify(info, (key, value) => (key === "mapId" ? undefined : value));
  return stable(a) === stable(b);
}
export type Result = Awaited<ReturnType<typeof queryPortal>>;

async function readCatalog(bus: Bus, area: string, params: Params) {
  const { page } = params;
  const { directoryPage } = await import("@sva/bus/server");

  const catalog =
    page === "az"
      ? await directoryPage(
          (offset) => bus.catalog(area, offset, 500),
          params.letter,
          Number(params.offset ?? 0),
        )
      : {
          ...(!page || page === "start" || page === "suche"
            ? await bus.catalog(area, 0, 100)
            : { items: [], total: 0 }),
          letterRows: undefined,
          letters: [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"],
          offset: 0,
        };
  return catalog;
}
async function getDirectory(bus: Bus, area: string, params: Params, view: View) {
  const { page } = params;
  const catalog = await readCatalog(bus, area, params);
  const popular = await popularServices(bus, area, page, view, catalog.items);
  const offset = Number(params.offset ?? 0);
  const topics =
    page === "privat" || page === "unternehmen"
      ? await (await import("./topics.server")).readTopics(
          bus,
          area,
          view.presentation.topicRoots[page],
          params.topic,
          offset,
        )
      : [];
  const officeDirectory =
    page === "behoerden"
      ? await (await import("./office-directory.server")).readOfficeDirectory(
          bus,
          area,
          offset,
          params.office,
          params.letter,
        )
      : null;
  return { catalog, popular, topics, officeDirectory };
}

async function popularService(bus: Bus, id: string, area: string) {
  const { missingService } = await import("./registry.server");
  try {
    return await bus.service(id, area);
  } catch (error) {
    // Eine gelöschte Empfehlung macht die Startseite nicht zur fehlenden Seite.
    if (!missingService(error)) throw error;
    return null;
  }
}
async function popularServices(
  bus: Bus,
  area: string,
  page: Params["page"],
  view: View,
  items: ReadonlyArray<{ id: string; name: string }>,
) {
  const ids = view.presentation.navigation.includes("popular") ? view.popularServiceIds : [];

  const popular: { id: string; name: string }[] = [];
  if (!page || page === "start") {
    for (const id of new Set(ids)) {
      const entry = items.find((item) => item.id === id) ?? (await popularService(bus, id, area));
      if (entry) popular.push({ id, name: entry.name });
    }
  }
  return popular;
}
// Only the rendered letter list can be paged without a new server request.
// On unmount, reload, letter change or location change we always read fresh data.
let visibleLetter: { params: Params; result: Extract<Result, { type: "page" }> } | undefined;
export function trackLetter(params: Params, result: Result) {
  if (
    params.page !== "az" ||
    !params.letter ||
    result.type !== "page" ||
    !result.catalog.letterRows
  )
    return;
  const active = { params, result };
  visibleLetter = active;
  return () => {
    if (visibleLetter === active) visibleLetter = undefined;
  };
}
export function sameCatalogContext(params: Params, next: Params) {
  return (
    next.page === "az" &&
    !next.service &&
    !next.ref &&
    !next.office &&
    params.lang === next.lang &&
    params.area === next.area
  );
}
function isLetterPageChange(params: Params, next: Params) {
  return (
    sameCatalogContext(params, next) &&
    params.letter === next.letter &&
    params.offset !== next.offset
  );
}
function turnPage(next: Params) {
  if (!visibleLetter || !isLetterPageChange(visibleLetter.params, next)) return;
  const { result } = visibleLetter;
  const rows = result.catalog.letterRows;
  const offset = Number(next.offset ?? 0);
  if (!rows || offset % 20 !== 0 || offset >= rows.length) return;
  return {
    ...result,
    catalog: { ...result.catalog, offset, items: rows.slice(offset, offset + 20) },
  };
}
// Nur die letzte Suche im Tab merkt sich bereits gezeigte IDs pro Gebiet und Sprache.
export async function loadPortal(params: Params): Promise<Result> {
  const visible = turnPage(params);
  if (visible) return visible;
  const q = params.page === "suche" ? recall(params.ref) : "";
  const result = await queryPortal({ data: { ...params, q } });
  if (result.type !== "results" || !recent || recent.id !== params.ref) return result;
  const key = `${result.area}-${params.lang ?? "de"}`;
  const visited = recent.pages.get(key) ?? new Map<number, string[]>();
  recent.pages.set(key, visited);
  return filterVisited(result, visited);
}
function filterVisited(
  result: Extract<Result, { type: "results" }>,
  visited: Map<number, string[]>,
) {
  const { list } = result;

  const seen = new Set<string>();
  for (const [offset, ids] of visited) {
    if (offset < list.offset) for (const id of ids) seen.add(id);
  }
  visited.set(
    list.offset,
    list.items.map((item) => item.id),
  );
  return { ...result, list: { ...list, items: list.items.filter((item) => !seen.has(item.id)) } };
}

function hierarchy(
  {
    areas,
    areaParents,
    defaultAreaId: root,
  }: {
    areas: Readonly<Record<string, string>>;
    areaParents: Readonly<Record<string, string>>;
    defaultAreaId: string;
  },
  area: string,
) {
  const chain: string[] = [];
  for (let id: string | undefined = area; id && id !== root; id = areaParents[id]) {
    const name = areas[id] ?? "";
    chain.unshift(name.replace(/ \(.+\)$/, ""));
    if (!areaParents[id]) {
      const parent = /\(([^()]+)\)$/.exec(name)?.[1];
      if (parent) chain.unshift(parent);
    }
  }
  return ["Brandenburg", areas[root]?.replace(/^Gesamtes /, "") ?? "", ...chain].filter(Boolean);
}
export const retryPart = createServerFn({ method: "POST" })
  .validator(
    z.object({
      area: z.string().regex(/^\d{1,20}$/),
      service: z.string().regex(/^\d{1,20}$/),
      part: z.enum(["office", "forms"]),
    }),
  )
  .handler(async ({ data }) => {
    const { requestPortal, readOffices, readForms } = await import("./registry.server");
    const { view, fixture, connect } = requestPortal();
    if (
      (data.area === view.defaultAreaId) === view.presentation.features.location ||
      !Object.hasOwn(view.areas, data.area)
    )
      throw new Error("Ungültiges Gebiet");
    const bus = connect();
    if (data.part === "forms")
      return { forms: await readForms(bus, data.service, data.area, true, fixture) };
    const name = hierarchy(view, data.area).at(-1) ?? "";
    return { office: await readOffices(bus, data.service, data.area, true, name, fixture) };
  });

const id = z.string().regex(/^\d{1,20}$/);
export const loadAccess = createServerFn({ method: "POST" })
  .validator(z.object({ area: id, service: id, topic: z.boolean() }))
  .handler(async ({ data }) => {
    const { requestPortal } = await import("./registry.server");
    const { listAccess, topicAccess } = await import("./list-access.server");
    const { view, connect, fixture } = requestPortal();
    if (!Object.hasOwn(view.areas, data.area)) return null;
    const local = data.area !== view.defaultAreaId || !view.presentation.features.location;
    if (data.topic) {
      if (!view.presentation.features.topics || (!local && view.locationPolicy === "before-search"))
        return null;
      return topicAccess(connect(), data.area, data.service, view.portalId, fixture, local);
    }
    if (!local || !view.presentation.features.location) return null;
    const link = await listAccess(connect(), data.area, data.service, view.portalId, fixture).catch(
      () => null,
    );
    return link ? { ...link, intro: "", office: "", multipleOffices: false } : null;
  });

export const loadTopics = createServerFn({ method: "POST" })
  .validator(z.object({ area: id }))
  .handler(async ({ data }) => {
    const { requestPortal } = await import("./registry.server");
    const { view, connect } = requestPortal();
    if (
      !searchAreaAllowed(view, data.area) ||
      !availableRequest(view, data.area, "privat") ||
      !view.presentation.navigation.includes("topics")
    )
      return null;
    const { topicPreview } = await import("./topics.server");
    return topicPreview(connect(), data.area, view.presentation.topicRoots);
  });
