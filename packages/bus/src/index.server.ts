import { z } from "zod";
import { fixtureResponse } from "./fixtures.ts";

const id = z.string().regex(/^\d{1,20}$/);
const term = z.string().trim().min(1).max(120);
const page = z.object({
  offset: z.number().int().nonnegative(),
  limit: z.number().int().min(1).max(500),
});
const entity = z.object({ id, name: z.string().trim().min(1) });
const counts = {
  count: z.number().int().nonnegative(),
  totalCount: z.number().int().nonnegative(),
};
const area = entity.extend({
  ags: z.string().optional().catch(undefined),
  areaType: z.unknown().optional(),
  parent: z.unknown().optional(),
  administrativeAddress: z
    .object({ address: z.string(), website: z.string().optional() })
    .optional(),
  displayName: z.string().optional(),
});
const areas = z
  .object({ ...counts, values: z.array(area) })
  .refine((v) => v.values.length === v.count && v.count <= v.totalCount);
const records = z.array(z.record(z.string(), z.unknown())).optional();
function relationSchema() {
  return z.array(entity.nullable().catch(null)).nullish().catch([]);
}
const relations = relationSchema();
const online = entity.extend({
  supportedLanguages: z.array(z.string()).catch([]),
  identificationTypes: z
    .array(z.object({ name: z.string(), notPublic: z.boolean().optional() }))
    .catch([]),
  trustLevel: z.string().optional(),
  onlinePaymentRequired: z.string().optional(),
});
const service = entity.extend({
  translatedLanguages: z.array(z.string()).catch([]).optional(),
  furtherPstObjectsWithActivity: relations,
  furtherPstObjectsWithActivityAndDetail: relations,
  relatedPublicServiceTypes: relations,
  categories: z.array(entity).optional(),
  charges: records,
  periods: records,
  servicePeriods: records,
  documents: records,
  textBlocks: records,
  onlineServices: records,
  fullyOnline: z.boolean().optional().catch(undefined),
  teaser: z.unknown().optional(),
  lastUpdated: z.unknown().optional(),
});
const person = z
  .object({
    id: z.string().trim().min(1).max(256),
    visible: z.literal(true),
    anonymize: z.literal(false),
    firstName: z.string().optional(),
    lastName: z.string().trim().min(1),
    title: z.string().optional(),
    nameAddition: z.string().optional(),
    communication: records,
    organisationalUnits: z.array(z.object({ id })),
    competences: z.array(
      z.object({
        publicServiceType: z.object({ id }).optional(),
        areas: z.array(z.object({ id })),
        competenceCriterias: z.array(z.string()),
        miscCriterias: z.array(z.string()),
      }),
    ),
  })
  .nullable()
  .catch(null);
function optionalId() {
  return id.optional().catch(undefined);
}
const office = entity.extend({
  parentId: optionalId(),
  addresses: records,
  communications: records,
  appointmentRequired: z.boolean().optional(),
  optionalName: z.string().optional(),
  openingHours: z.string().optional(),
  onlineAppointment: z.unknown().optional(),
});
const form = entity.extend({ links: records, localForm: z.boolean().optional() });
function hits<T extends z.ZodType>(item: T) {
  return z
    .object({
      ...counts,
      results: z.array(
        z
          .object({ object: z.unknown().optional() })
          .transform((v) => v.object)
          .pipe(item),
      ),
    })
    .refine((v) => v.results.length === v.count && v.count <= v.totalCount)
    .transform((v) => ({ total: v.totalCount, items: v.results }));
}
type Kind =
  | "config"
  | "invalid-input"
  | "access"
  | "rate-limit"
  | "upstream"
  | "not-found"
  | "http"
  | "timeout"
  | "transport"
  | "invalid-response";
export class BusError extends Error {
  readonly kind: Kind;
  readonly retryAfterSeconds?: number;
  constructor(kind: Kind, retryAfterSeconds?: number) {
    super(kind);
    this.name = "BusError";
    this.kind = kind;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}
type Transport = (url: URL, options: RequestInit) => Promise<Response>;
type Config = { mode: "fixture" } | { mode: "live"; key: string; timeoutMs?: number };
function valid<T>(schema: z.ZodType<T>, value: unknown): T {
  const res = schema.safeParse(value);
  if (!res.success) throw new BusError("invalid-input");
  return res.data;
}
function retry(header: string | null) {
  if (!header) return undefined;
  const s = /^\d+$/.test(header)
    ? Number(header)
    : Math.ceil((Date.parse(header) - Date.now()) / 1000);
  return Number.isFinite(s) ? Math.max(0, s) : undefined;
}
type Failure = {
  timestamp: string;
  request: { method: "GET"; operation: string; language: string; state: "BB" };
  response: { status: number | null; kind: Kind; retryAfterSeconds?: number };
};
export type BusObserver = {
  (seconds: number, error: boolean, failure: Failure | undefined, status: number | null): void;
  start?: () => void;
};
export function createBus(config: Config, transport: Transport = fetch, observe?: BusObserver) {
  const live = config.mode === "live";
  const key = live ? config.key.trim() : "";
  const timeout = live ? (config.timeoutMs ?? 8000) : 8000;
  if ((live && !key) || !Number.isInteger(timeout) || timeout < 1 || timeout > 60000)
    throw new BusError("config");
  async function get<T>(
    path: string,
    params: Record<string, string | number>,
    schema: z.ZodType<T>,
    language: "de" | "en" = "de",
  ): Promise<T> {
    const url = new URL(`https://bus-api.smart-village.app/api/v1/${path}`);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
    const signal = AbortSignal.timeout(timeout);
    const start = performance.now();
    let status: number | null = null;
    let failure: Failure | undefined;
    if (live) observe?.start?.();
    try {
      const res = live
        ? await transport(url, {
            method: "GET",
            signal,
            redirect: "error",
            cache: "no-store",
            headers: {
              "x-api-key": key,
              "x-federal-state": "BB",
              "Accept-Language": language,
              Accept: "application/json",
            },
          })
        : fixtureResponse(url, language);
      status = res.status;
      checkResponse(res, path);
      const result = schema.safeParse(await res.json());
      if (!result.success) throw new BusError("invalid-response");
      return result.data;
    } catch (err) {
      const problem = err instanceof BusError ? err : transportError(err, signal);
      if (problem.kind !== "not-found")
        failure = {
          timestamp: new Date().toISOString(),
          request: {
            method: "GET",
            operation: path.replace(/\/\d+$/, "/{id}"),
            language,
            state: "BB",
          },
          response: { status, kind: problem.kind, retryAfterSeconds: problem.retryAfterSeconds },
        };
      throw problem;
    } finally {
      if (live) observe?.((performance.now() - start) / 1000, !!failure, failure, status);
    }
  }
  const pagination = (offset: number, limit: number) => valid(page, { offset, limit });
  const pair = (pstId: string, areaId: string) => ({
    pstId: valid(id, pstId),
    areaId: valid(id, areaId),
  });
  return {
    async areas(query: string, offset = 0, limit = 20) {
      const data = await get(
        "political-area/search",
        { searchWords: valid(term, query), ...pagination(offset, limit) },
        areas,
      );
      return { total: data.totalCount, items: data.values };
    },
    search(query: string, areaId: string, offset = 0, limit = 20, language: "de" | "en" = "de") {
      return get(
        "pstExtended/find",
        { searchWord: valid(term, query), areaId: valid(id, areaId), ...pagination(offset, limit) },
        hits(entity),
        language,
      );
    },
    catalog(areaId: string, offset = 0, limit = 100) {
      return get(
        "pst/find",
        {
          searchWord: "",
          selectAttributes: "id,name",
          areaId: valid(id, areaId),
          ...pagination(offset, limit),
        },
        hits(entity),
      );
    },
    categories(areaId: string, offset = 0, limit = 500) {
      return get(
        "pstCategory/find",
        {
          searchWord: "",
          areaId: valid(id, areaId),
          selectAttributes: "id,name,parentId,position,publicServiceTypes",
          ...pagination(offset, limit),
        },
        hits(
          entity.extend({
            parentId: id.optional(),
            position: z.number().optional(),
            publicServiceTypes: z.array(entity).default([]),
          }),
        ),
      );
    },
    officeDirectory(areaId: string, offset = 0, limit = 500) {
      return get(
        "ou/findByArea",
        {
          areaId: valid(id, areaId),
          selectAttributes: "id,name,placename",
          ...pagination(offset, limit),
        },
        hits(entity.extend({ placename: z.string().optional() })),
      );
    },
    async officeDetail(officeId: string) {
      const checked = valid(id, officeId);
      const result = await get(
        `ou/${checked}`,
        {},
        office.refine((row) => row.id === checked),
      );
      return result;
    },
    async people(pstId: string, areaId: string, offset = 0) {
      const response = await get(
        "person/find",
        {
          ...pair(pstId, areaId),
          ...pagination(offset, 100),
          selectAttributes:
            "id,visible,anonymize,firstName,lastName,title,nameAddition,communication,organisationalUnits,competences",
        },
        hits(person),
      );
      return {
        ...response,
        received: response.items.length,
        items: response.items.flatMap((row) => (row ? [row] : [])),
      };
    },
    applicationLinks(pstId: string, areaId: string) {
      return get(
        "common/onlineApplicationLink",
        pair(pstId, areaId),
        z.array(z.object({ name: z.string().optional(), url: z.string() })),
      );
    },
    onlineDetails(pstId: string, areaId: string, offset = 0) {
      return get(
        "os/findByCompetence",
        { ...pair(pstId, areaId), ...pagination(offset, 100) },
        hits(online),
      );
    },
    initials(letter: string, areaId: string, language: "de" | "en") {
      return get(
        "pst/startsWith",
        {
          startsWith: valid(z.string().regex(/^[A-ZÄÖÜ]$/), letter),
          areaId: valid(id, areaId),
          selectAttributes: "id,name",
          ...pagination(0, 500),
        },
        hits(entity),
        language,
      );
    },
    async service(pstId: string, areaId: string, language: "de" | "en" = "de") {
      const ids = pair(pstId, areaId);
      const result = await get(
        `pstExtended/${ids.pstId}`,
        { areaId: ids.areaId },
        service.refine((row) => row.id === ids.pstId),
        language,
      );
      return result;
    },
    offices(pstId: string, areaId: string, offset = 0, limit = 50) {
      return get(
        "ou/findByCompetence",
        { ...pair(pstId, areaId), ...pagination(offset, limit) },
        hits(office),
      );
    },
    forms(pstId: string, areaId: string, offset = 0, limit = 50) {
      return get(
        "form/find",
        { ...pair(pstId, areaId), includeLocalForms: "true", ...pagination(offset, limit) },
        hits(form),
      );
    },
  };
}
export function configuredBus(env: NodeJS.ProcessEnv, observe?: BusObserver) {
  const mode = env.BUS_DATA_MODE ?? "fixture";
  if (mode === "fixture") return createBus({ mode });
  if (mode !== "live") throw new BusError("config");
  return createBus({ mode, key: env.BUS_BB_CONNECTOR_API_KEY ?? "" }, fetch, observe);
}

function checkResponse(res: Response, path: string) {
  if (res.status === 404 && path.startsWith("pstExtended/")) throw new BusError("not-found");

  if (!res.ok) {
    if (res.status === 401 || res.status === 403) throw new BusError("access");
    if (res.status === 429) throw new BusError("rate-limit", retry(res.headers.get("retry-after")));
    throw new BusError(res.status >= 500 ? "upstream" : "http");
  }
}

export { formView, officeView, serviceView } from "./detail.ts";
export { collectPages, directoryInitial, directoryPage } from "./pages.ts";
export { applications, busLink } from "./service-targets.ts";

function transportError(err: unknown, signal: AbortSignal): BusError {
  if (signal.aborted || (err instanceof Error && err.name === "TimeoutError"))
    return new BusError("timeout");
  return new BusError(err instanceof SyntaxError ? "invalid-response" : "transport");
}
