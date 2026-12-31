import { z } from "zod";
import { searchTeaser } from "./detail.ts";
import {
  BusError,
  type BusObserver,
  type Config,
  createRequest,
  type Transport,
} from "./transport.server.ts";

const id = z.string().regex(/^\d{1,20}$/);
const term = z.string().trim().min(1).max(120);
const page = z.object({
  offset: z.number().int().nonnegative(),
  limit: z.number().int().min(1).max(500),
});
const entity = z.object({ id, name: z.string().trim().min(1) });
const searchBlock = z
  .object({
    type: z.object({ key: z.string() }),
    text: z.unknown().optional(),
  })
  .nullable()
  .catch(null);
const searchHit = entity
  .extend({ teaser: z.unknown().optional(), textBlocks: z.array(searchBlock).catch([]) })
  .transform(({ id, name, teaser, textBlocks }) => {
    const texts = textBlocks.flatMap((block) => (block?.type.key === "TEASER" ? [block.text] : []));
    const summary = searchTeaser(teaser, name, texts);
    return summary ? { id, name, summary } : { id, name };
  });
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
function valid<T>(schema: z.ZodType<T>, value: unknown): T {
  const res = schema.safeParse(value);
  if (!res.success) throw new BusError("invalid-input");
  return res.data;
}
const pagination = (offset: number, limit: number) => valid(page, { offset, limit });
const pair = (pstId: string, areaId: string) => ({
  pstId: valid(id, pstId),
  areaId: valid(id, areaId),
});

type RequestBus = ReturnType<typeof createRequest>;
function catalogQueries(get: RequestBus) {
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
        hits(searchHit),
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
  };
}
function officeQueries(get: RequestBus) {
  return {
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
    offices(pstId: string, areaId: string, offset = 0, limit = 50) {
      return get(
        "ou/findByCompetence",
        { ...pair(pstId, areaId), ...pagination(offset, limit) },
        hits(office),
      );
    },
  };
}
function serviceQueries(get: RequestBus) {
  return {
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
    forms(pstId: string, areaId: string, offset = 0, limit = 50) {
      return get(
        "form/find",
        { ...pair(pstId, areaId), includeLocalForms: "true", ...pagination(offset, limit) },
        hits(form),
      );
    },
  };
}
export function createBus(config: Config, transport: Transport = fetch, observe?: BusObserver) {
  const get = createRequest(config, transport, observe);
  return { ...catalogQueries(get), ...officeQueries(get), ...serviceQueries(get) };
}
export type BusClient = ReturnType<typeof createBus>;
