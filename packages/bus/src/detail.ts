import { type DefaultTreeAdapterTypes, parseFragment } from "parse5";
import { z } from "zod";
import { applications, busLink } from "./service-targets.ts";

type Fields = Record<string, unknown>;
function label(value: unknown) {
  return z.object({ name: z.string() }).safeParse(value).data?.name ?? "";
}
function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}
type Reference = { name: string; url: string };
const elements = [
  "p",
  "ul",
  "ol",
  "li",
  "table",
  "caption",
  "thead",
  "tbody",
  "tfoot",
  "tr",
  "td",
  "th",
] as const;
type Part =
  | { kind: "text"; value: string; id: number }
  | { kind: (typeof elements)[number]; children: Part[]; id: number };
function clean(value: string) {
  return value
    .replace(/[ \t]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
function embeddedLink(
  node: DefaultTreeAdapterTypes.Element,
  content: string,
  embedded?: Reference[],
) {
  if (node.tagName !== "a" || !embedded) return;
  const url = busLink(node.attrs.find((a) => a.name === "href")?.value);
  if (url && !embedded.some((link) => link.url === url))
    embedded.push({ name: content.trim() || url, url });
}
function elementTarget(name: string, out?: Part[]) {
  const tag = elements.find((item) => item === name);
  if (!out || !tag) return out;
  const children: Part[] = [];
  out.push({ kind: tag, children, id: out.length });
  return children;
}
function append(out: Part[] | undefined, value: string) {
  if (out) {
    const last = out.at(-1);
    if (last?.kind === "text") last.value += value;
    else out.push({ kind: "text", id: out.length, value });
  }
  return value;
}
function plainBlock(tag: string, content: string, block: boolean) {
  if (["th", "td"].includes(tag)) return `${content.trim()} `;
  if (tag === "li") return `• ${content.trim()}\n`;
  if (tag === "tr") return `${content.trim()}\n`;
  if (tag === "table" || tag === "ul" || tag === "ol")
    return `\n${content.trim().replace(/\n[ \t]*\n+/g, "\n")}\n`;
  return block ? `\n${content}\n` : content;
}
function readable(input: unknown, embedded?: Reference[], parts?: Part[]) {
  const html = text(input);
  if (!html) return "";

  function visit(node: DefaultTreeAdapterTypes.ChildNode, depth: number, out?: Part[]): string {
    if (depth > 60) return "";
    if ("value" in node) return append(out, node.value);
    if (
      !("tagName" in node) ||
      ["script", "style", "iframe", "template", "svg", "object", "noscript"].includes(node.tagName)
    )
      return "";
    const tag = node.tagName;
    if (tag === "br") return append(out, "\n");
    const block = /^(p|div|h[1-6]|tr)$/.test(tag);
    const target = elementTarget(tag, out);
    if (block && target === out) append(out, "\n");
    const content = node.childNodes.map((n) => visit(n, depth + 1, target)).join("");
    if (block && target === out) append(out, "\n");
    embeddedLink(node, content, embedded);
    return plainBlock(tag, content, block);
  }
  const body = clean(
    parseFragment(html)
      .childNodes.map((n) => visit(n, 0, parts))
      .join(""),
  );
  if (parts) normalize(parts);
  return body;
}
export function shortSummary(value: string, title: string) {
  const text = value.replace(/\s+/g, " ").trim();
  if (text === title.replace(/\s+/g, " ").trim()) return "";
  if (text.length <= 210) return text;
  const prefix = text.slice(0, (text.codePointAt(206) ?? 0) > 0xffff ? 206 : 207);
  const space = prefix.lastIndexOf(" ");
  return `${space < 0 ? prefix : prefix.slice(0, space)}…`;
}

function teaserText(texts: string[]) {
  return [...new Set(texts.filter(Boolean))].join("\n\n");
}

export function searchTeaser(value: unknown, title: string, blocks: unknown[]) {
  const preferred = teaserText(blocks.map((block) => readable(block)));
  return shortSummary(preferred, title) || shortSummary(readable(value), title);
}

function normalize(parts: Part[]) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const part = parts[i];
    if (!part) continue;
    if (part.kind === "text") {
      part.value = clean(part.value);
      if (!part.value) parts.splice(i, 1);
    } else normalize(part.children);
  }
}
function links(value: unknown) {
  const entries = z.array(z.unknown()).safeParse(value).data ?? [];
  return entries.flatMap((item) => {
    const row = z
      .object({ name: z.string().optional(), url: z.string().optional() })
      .safeParse(item).data;
    const url = busLink(row?.url);
    const name = text(row?.name) || url;
    return name ? [{ name, url }] : [];
  });
}
function section(row: Fields) {
  const key = z.object({ key: z.string() }).safeParse(row.type).data?.key ?? "";
  const references = links(row.externalLinks);
  const parts: Part[] = [];
  const body = readable(row.text, references, parts);
  return {
    key,
    localArea: "",
    title: label(row.type),
    body,
    references,
    entries: [] as ReturnType<typeof entry>[],
    parts: parts.some((p) => p.kind !== "text") ? parts : [],
  };
}
type Extras = {
  charges?: Fields[];
  periods?: Fields[];
  servicePeriods?: Fields[];
  documents?: Fields[];
};
const units = new Map([
  ["MINUTE", ["Minute", "Minuten"]],
  ["STUNDE", ["Stunde", "Stunden"]],
  ["TAG", ["Tag", "Tage"]],
  ["WERKTAG", ["Werktag", "Werktage"]],
  ["ARBEITSTAG", ["Arbeitstag", "Arbeitstage"]],
  ["WOCHE", ["Woche", "Wochen"]],
  ["MONAT", ["Monat", "Monate"]],
  ["JAHR", ["Jahr", "Jahre"]],
]);
const euro = new Intl.NumberFormat("de-DE", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 20,
});
function span(value: unknown, unit: unknown) {
  if (typeof value !== "number") return "";
  const code = text(unit);
  if (code === "EUR") return euro.format(value);
  const suffix = units.get(code)?.[value === 1 ? 0 : 1] ?? code;
  return [String(value).replace(".", ","), suffix].filter(Boolean).join(" ");
}
function interval(from: string, to: string) {
  if (from && to) return [from, to].join(" – ");
  if (to) return `bis ${to}`;
  return from;
}
function dates(from: unknown, to: unknown) {
  const start = text(from).split("T")[0] ?? "";
  const end = text(to).split("T")[0] ?? "";
  return start && !end ? `ab ${start}` : interval(start, end);
}
function amountOrPeriod(row: Fields) {
  const unit = row.currency ?? row.periodUnit;
  const from = span(row.amount ?? row.lowerLimit ?? row.timeSpan, unit);
  const to = span(row.amountTo ?? row.upperLimit ?? row.timeSpanTo, row.periodUnitTo ?? unit);
  return row.lowerLimit !== undefined && from && !to ? `ab ${from}` : interval(from, to);
}
function entry(row: Fields, id: number, references: Reference[]) {
  const start = references.length;
  const own: Reference[] = [];
  const validity = dates(row.validFrom, row.validTo);
  const url = busLink(row.chargeSpecificationUrl);
  const name = text(row.name);
  if (url) own.push({ name: "Gebühreninformation", url });
  const value = amountOrPeriod(row) || (row.type === "KOSTENFREI" ? "Kostenfrei" : "");
  const notes = [
    row.type === "KOSTENFREI" && value !== "Kostenfrei" && name.toLowerCase() !== "kostenfrei"
      ? "Kostenfrei"
      : "",
    readable(row.note, own),
    readable(row.description, own),
    dates(row.dateFrom, row.dateTo),
    text(row.periodRepetition ?? row.PeriodRepetition),
    validity && `Gültig ${validity}`,
    row.prepayment === true ? "Vorkasse möglich" : "",
  ].filter(Boolean);
  references.push(...own);
  return {
    id,
    name: name.toLowerCase() === value.toLowerCase() ? "" : name,
    value,
    notes,
    links: own.map((_, i) => start + i),
  };
}
function structured(service: Extras, hierarchy: string[]) {
  const groups: [string, Fields[] | undefined][] = [
    ["Kosten", service.charges],
    ["Fristen", service.periods],
    ["Bearbeitungsdauer", service.servicePeriods],
    ["Unterlagen", service.documents],
  ];
  return groups.flatMap(([title, entries]) => {
    const byArea = new Map<string, Fields[]>();
    for (const entry of entries ?? []) {
      const scope = text(entry.restrictedArea);
      if (scope && rankArea(entry, hierarchy) < 0) continue;
      const group = byArea.get(scope) ?? [];
      group.push(entry);
      byArea.set(scope, group);
    }
    return [...byArea]
      .sort(
        ([a], [b]) =>
          rankArea({ restrictedArea: a }, hierarchy) - rankArea({ restrictedArea: b }, hierarchy),
      )
      .flatMap(([localArea, group]) => {
        const references: Reference[] = [];
        const entries = group
          .map((row, id) => entry(row, id, references))
          .filter((x) => x.name || x.value || x.notes.length || x.links.length);
        if (!entries.length) return [];
        const body = entries
          .flatMap((x) => [x.name, x.value, ...x.notes])
          .filter(Boolean)
          .join("\n");
        return [
          {
            key: [title, localArea].filter(Boolean).join("-"),
            localArea,
            title: [title, localArea].filter(Boolean).join(" · "),
            body,
            entries,
            parts: [] as Part[],
            references,
          },
        ];
      });
  });
}
function rankArea(value: Fields, hierarchy: string[]) {
  const normalize = (value: string) =>
    value.replace(/^(Gemeinde|Stadt|Landkreis|Amt|Ortsteil) /, "").trim();
  return hierarchy.findIndex((name) => {
    const scope = text(value.restrictedArea);
    if (/^(Amt|Gemeinde|Stadt|Landkreis|Ortsteil) /.test(name)) return scope === name;
    return normalize(scope) === name;
  });
}
function specialisations(row: Fields, hierarchy: string[]) {
  const parts = rows(row.specialisations);
  const rank = (value: Fields) => rankArea(value, hierarchy);
  return parts
    .filter((x) => rank(x) >= 0)
    .sort((a, b) => rank(a) - rank(b))
    .map((x) => {
      const area = text(x.restrictedArea);
      const block = section({ ...x, type: row.type });
      return {
        ...block,
        localArea: area,
        title: [block.title, area].join(" · "),
        key: [block.key, area].join("-"),
      };
    });
}
type Related = { id: string; name: string };
type Relations = {
  furtherPstObjectsWithActivity?: (Related | null)[] | null;
  furtherPstObjectsWithActivityAndDetail?: (Related | null)[] | null;
  relatedPublicServiceTypes?: (Related | null)[] | null;
};
function relatedServices(service: Relations & { id: string }) {
  const seen = new Set([service.id]);
  const items: Related[] = [];
  for (const group of [
    service.furtherPstObjectsWithActivity,
    service.furtherPstObjectsWithActivityAndDetail,
    service.relatedPublicServiceTypes,
  ]) {
    for (const item of group ?? []) {
      if (!item || seen.has(item.id)) continue;
      seen.add(item.id);
      items.push(item);
    }
  }
  return items;
}
export function serviceView(
  service: Extras &
    Relations & {
      id: string;
      name: string;
      teaser?: unknown;
      lastUpdated?: unknown;
      textBlocks?: Fields[];
      onlineServices?: Fields[];
    },
  area: string,
  local: boolean,
  preview: boolean,
  hierarchy: string[] = [],
) {
  const blocks = (service.textBlocks ?? []).flatMap((row) => {
    const base = section(row);
    if (!local && base.key === "ZUSTSTELLE") return [];
    return [base, ...specialisations(row, hierarchy)];
  });
  // Das separate Listenfeld kann einen gekürzten Auszug aus dem Kurztext enthalten.
  const teasers = blocks.filter((block) => block.key === "TEASER");
  const intro = teaserText(teasers.map((block) => block.body)) || readable(service.teaser);
  const sections = blocks.filter(
    (b) => b.key !== "TEASER" && b.title && (b.body || b.references.length),
  );
  return {
    name: service.name,
    id: service.id,
    intro,
    introReferences: teasers.flatMap((block) => block.references),
    related: relatedServices(service),
    sections: [...sections, ...structured(service, hierarchy)],
    updated: /^\d{4}-\d{2}-\d{2}/.exec(text(service.lastUpdated))?.[0] ?? "",
    ...applications(local ? (service.onlineServices ?? []) : [], area, preview),
  };
}
function rows(input: unknown) {
  return z.array(z.record(z.string(), z.unknown()).catch({})).safeParse(input).data ?? [];
}
function booleanLabel(value: unknown, yes: string, no: string) {
  if (typeof value !== "boolean") return "";
  return value ? yes : no;
}
function directions(row: Fields) {
  const access = [
    booleanLabel(row.wheelchairAccessible, "Barrierefreier Zugang", "Kein barrierefreier Zugang"),
    booleanLabel(row.elevator, "Aufzug vorhanden", "Kein Aufzug"),
    readable(row.accessibleInfo),
  ].filter(Boolean);
  const parking = rows(row.parkingLots)
    .map((p) =>
      [
        label(p.type),
        text(p.name),
        typeof p.count === "number" ? `Anzahl ${p.count}` : "",
        booleanLabel(p.feeApply, "gebührenpflichtig", "gebührenfrei"),
      ]
        .filter(Boolean)
        .join(" · "),
    )
    .filter(Boolean);
  const stops = rows(row.transportationStops)
    .map((stop) =>
      [
        text(stop.name),
        ...rows(stop.lines).map((line) =>
          [label(line.type), text(line.name)].filter(Boolean).join(" "),
        ),
      ]
        .filter(Boolean)
        .join(" · "),
    )
    .filter(Boolean);
  const link = z
    .object({ link: z.string(), linkTitle: z.string().optional() })
    .safeParse(row.descriptionLink).data;
  return {
    access,
    parking,
    stops,
    directionsUrl: busLink(link?.link),
    directionsTitle: text(link?.linkTitle),
  };
}
function address(row: Fields) {
  const type = label(row.type);
  const street = [text(row.street), text(row.houseNumber)].filter(Boolean).join(" ");
  const city = label(row.area).trim();
  const place = [text(row.zipcode), city].filter(Boolean).join(" ");
  const mailbox = text(row.mailbox);
  const location = [street, mailbox, place].filter(Boolean).join("\n");
  const comment = readable(row.comment);
  const visit = Boolean(
    city &&
      text(row.street) &&
      !mailbox &&
      !/^postfach(?:\s|\d|$)/i.test(street) &&
      !/postanschrift|postfach|postadresse|briefanschrift/i.test(type),
  );
  return {
    ...directions(row),
    type,
    location,
    comment,
    visitAddress: visit
      ? {
          street: text(row.street),
          house: text(row.houseNumber),
          postcode: text(row.zipcode),
          city,
        }
      : null,
    visitArea: visit ? city : "",
    mapQuery: visit ? [street, place].join(", ") : "",
  };
}

function contactUrl(type: string, value: string) {
  if (type === "WWW") {
    return (
      busLink(value) ||
      (/^[^\s./:@?#]+(?:\.[^\s./:@?#]+)+(?:[/?#]|$)/u.test(value)
        ? busLink(`https://${value}`)
        : "")
    );
  }
  if (type === "Telefon") {
    const number = value
      .replace(/^tel:/i, "")
      .replace(/^\+49\s*\(0\)/, "+49")
      .replace(/[\s().-]/g, "");
    return /^\+?\d+$/.test(number) ? `tel:${number}` : "";
  }
  if (type === "Mail") {
    const mail = value.replace(/^mailto:/i, "");
    if (!/^[^\s@,;?]+@[^\s@,;?]+$/u.test(mail)) return "";
    const at = mail.indexOf("@");
    return `mailto:${encodeURIComponent(mail.slice(0, at))}@${encodeURIComponent(mail.slice(at + 1))}`;
  }
  return "";
}

export function officeView(office: {
  id: string;
  name: string;
  addresses?: Fields[];
  communications?: Fields[];
  optionalName?: string;
  appointmentRequired?: boolean;
  onlineAppointment?: unknown;
  openingHours?: string;
}) {
  const contacts = (office.communications ?? []).flatMap((row) => {
    const type = label(row.type);
    const value = text(row.value);
    if (!value || !["WWW", "Telefon", "Mail", "Fax"].includes(type)) return [];
    return [{ type, value, url: contactUrl(type, value) }];
  });
  const addresses = (office.addresses ?? [])
    .map(address)
    .filter(
      (a) =>
        a.type ||
        a.location ||
        a.comment ||
        a.access.length ||
        a.parking.length ||
        a.stops.length ||
        a.directionsUrl,
    );
  const visits = addresses.filter((a) => a.visitArea);
  return {
    id: office.id,
    name: office.name,
    addressArea: visits.length === 1 ? (visits[0]?.visitArea ?? "") : "",
    addresses,
    contacts,
    note: readable(office.optionalName),
    appointmentRequired: office.appointmentRequired === true,
    appointment: appointment(office.onlineAppointment),
    hours: readable(office.openingHours)
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .join("\n"),
  };
}

function appointment(value: unknown) {
  return busLink(
    typeof value === "string" ? value : z.object({ link: z.string() }).safeParse(value).data?.link,
  );
}
export function formView(form: { id: string; name: string; links?: Fields[] }, preview: boolean) {
  const urls = [...new Set((form.links ?? []).map((link) => busLink(link.url)).filter(Boolean))];
  return {
    id: form.id,
    name: form.name,
    urls: preview && urls.length ? [`/beispiel.html?art=${encodeURIComponent(form.id)}`] : urls,
  };
}
