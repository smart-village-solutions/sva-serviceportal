import type { BusClient as Bus } from "@sva/bus/client.server";
import { serviceView } from "@sva/bus/detail";
import { collectPages } from "@sva/bus/pages";
import { busLink } from "@sva/bus/service-targets";

type Detail = Awaited<ReturnType<Bus["service"]>>;
type Row = Record<string, unknown>;
type Target = { url: string; name?: string };
type Online = Awaited<ReturnType<Bus["onlineDetails"]>>["items"][number];

function dynamic(row: Row) {
  return (
    (Array.isArray(row.configurationParameters) && row.configurationParameters.length > 0) ||
    /[{}]|%7[bBdD]/.test(String(row.url))
  );
}

function targetMatches(rows: Row[], link: Target, url: string) {
  const exact = rows.filter((row) => row.url === url && (!link.name || link.name === row.name));
  const named = rows.filter((row) => link.name && link.name === row.name);
  const matches = exact.length ? exact : named.filter((row) => named.length === 1 || dynamic(row));
  return matches;
}
function generated(matches: Row[], link: Target, url: string) {
  const original = matches.length === 1 ? matches[0] : undefined;
  return { ...original, url, name: link.name || original?.name };
}
function remainingTargets(rows: Row[], blocked: (url: string) => boolean) {
  const chosen: Row[] = [];
  let linkBlocked = false,
    unresolved = false;
  for (const row of rows) {
    if (blocked(busLink(row.url))) linkBlocked = true;
    else if (dynamic(row)) unresolved = true;
    else chosen.push(row);
  }
  return { chosen, linkBlocked, unresolved };
}
export function resolveTargets(
  rows: Row[],
  links: Target[] | null,
  blocked: (url: string) => boolean,
) {
  const chosen: Row[] = [];
  let linkBlocked = false;
  const handled = new Set<Row>();
  for (const link of links ?? []) {
    const url = busLink(link.url);
    if (!url || dynamic(link)) continue;
    const matches = targetMatches(rows, link, url);
    for (const row of matches) handled.add(row);
    if (blocked(url) || matches.some((row) => blocked(busLink(row.url)))) {
      linkBlocked = true;
      continue;
    }
    chosen.push(generated(matches, link, url));
  }
  const remaining = remainingTargets(
    rows.filter((row) => !handled.has(row)),
    blocked,
  );
  return {
    chosen: chosen.concat(remaining.chosen),
    linkBlocked: linkBlocked || remaining.linkBlocked,
    unresolved: remaining.unresolved,
  };
}

export function onlineInfo(items: Online[], ids: string[]) {
  const item = items.find((x) => ids.includes(x.id));
  if (!item) return null;
  const trust = (
    { NIEDRIG: "Niedrig", SUBSTANTIELL: "Substanziell", HOCH: "Hoch" } as Record<string, string>
  )[item.trustLevel ?? ""];
  const languages = new Intl.DisplayNames(["de"], { type: "language" });
  return {
    identification: item.identificationTypes
      .filter((x) => x.notPublic === false)
      .map((x) => x.name)
      .join(", "),
    languages: item.supportedLanguages
      .filter((x) => /^[a-z]{2,3}$/i.test(x))
      .map((x) => languages.of(x))
      .join(", "),
    trust: typeof trust === "string" ? trust : "",
    payment: item.onlinePaymentRequired === "TRUE",
  };
}

export async function contextFor(
  bus: Bus,
  detail: Detail,
  area: string,
  local: boolean,
  english: boolean,
) {
  const id = detail.id;
  const [links, online, translation] = await Promise.all([
    local ? bus.applicationLinks(id, area).catch(() => null) : [],
    local && detail.onlineServices?.length
      ? collectPages((start) => bus.onlineDetails(id, area, start), 100).catch(() => [])
      : [],
    english && detail.translatedLanguages?.includes("en")
      ? bus.service(id, area, "en").catch(() => null)
      : null,
  ]);
  return { links, online, translation };
}

export function localized(
  detail: Detail,
  translation: Detail | null,
  area: string,
  local: boolean,
  fixture: boolean,
  hierarchy: string[],
) {
  const source = serviceView(detail, area, local, fixture, hierarchy);
  const en =
    translation &&
    serviceView(
      {
        ...translation,
        charges: undefined,
        periods: undefined,
        servicePeriods: undefined,
        documents: undefined,
      },
      area,
      local,
      fixture,
      [],
    );
  const translated =
    !!en &&
    (en.name !== source.name ||
      en.intro !== source.intro ||
      en.sections.some((s) => s.body && !source.sections.some((x) => x.body === s.body)));
  const alternate = translated ? en : null;
  const sections = source.sections.map((s) => ({ ...s, lang: "de" as const }));
  const english = alternate?.sections.map((s) => ({ ...s, lang: "en" as const })) ?? [];
  return {
    ...source,
    language: alternate ? ("en" as const) : ("de" as const),
    name: alternate?.name ?? source.name,
    intro: alternate?.intro || source.intro,
    introReferences: mergeReferences(source.introReferences, alternate?.introReferences ?? []),
    introLang: alternate?.intro ? "en" : "de",
    sections: mergeSections(sections, english),
  };
}

type Section = ReturnType<typeof serviceView>["sections"][number] & { lang: "de" | "en" };
// Auch Verweise erhalten, die ausschließlich in der deutschen Fassung vorliegen.
function mergeReferences(original: Section["references"], translated: Section["references"]) {
  const extra = original.filter(
    (link) => !translated.some((x) => x.url === link.url && (link.url || x.name === link.name)),
  );
  return [...translated, ...extra];
}
function mergeSections(original: Section[], english: Section[]) {
  const remaining = [...english];
  const sections = original.map((section) => {
    if (section.localArea) return section;
    const index = remaining.findIndex((x) => x.key === section.key);
    const match = remaining[index];
    if (!match) return section;

    remaining.splice(index, 1);
    return { ...match, references: mergeReferences(section.references, match.references) };
  });
  return [...sections, ...remaining];
}

type Person = Awaited<ReturnType<Bus["people"]>>["items"][number];
export async function visiblePeople(bus: Bus, id: string, area: string) {
  const rows: Person[] = [];
  let total: number | undefined;
  for (let offset = 0; offset < 10000; ) {
    const page = await bus.people(id, area, offset);
    total ??= page.total;
    if (total !== page.total || page.total > 10000 || (!page.received && offset < page.total))
      return [];
    rows.push(...page.items);
    offset += page.received;
    if (offset >= page.total) break;
  }
  return [...new Map(rows.map((row) => [row.id, row])).values()].filter(
    (person) =>
      person.visible &&
      !person.anonymize &&
      person.competences.some(
        (c) =>
          c.publicServiceType?.id === id &&
          c.areas.some((a) => a.id === area) &&
          !c.competenceCriterias.length &&
          !c.miscCriterias.length,
      ),
  );
}
