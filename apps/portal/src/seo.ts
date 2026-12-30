import { machineData } from "./machine-data";
import { publicPath } from "./public-path";
import type { Page, Params, Result } from "./research";

const names: Record<Page, [string, string]> = {
  start: ["", ""],
  az: ["Leistungen A–Z", "Services A–Z"],
  karte: ["Ortskarte", "Location map"],
  orte: ["Ortsverzeichnis", "Locations"],
  suche: ["Leistung suchen", "Search services"],
  behoerden: ["Behörden und Einrichtungen", "Offices and institutions"],
  konto: ["Mein Portal", "My portal"],
  hilfe: ["Hilfe und Kontakt", "Help and contact"],
  privat: ["Für Bürgerinnen und Bürger", "For residents"],
  unternehmen: ["Für Unternehmen", "For businesses"],
  impressum: ["Impressum", "Legal notice"],
  datenschutz: ["Datenschutz", "Privacy"],
  barrierefreiheit: ["Barrierefreiheit", "Accessibility"],
};
function catalogSuffix(page: Page, p: Params, en: boolean) {
  if (!["az", "privat", "unternehmen", "behoerden"].includes(page)) return "";
  const label = en ? "Page" : "Seite";
  const number = p.offset ? `${label} ${Number(p.offset) / 20 + 1}` : "";
  return [p.letter, number].filter(Boolean).join(" · ");
}
function headingFor(r: Result, page: Page, en: boolean) {
  if (page === "konto" && !en && r.view.profileName) return r.view.profileName;
  const fallback = names[page][en ? 1 : 0];
  if (r.type !== "page") return fallback;
  const topic = r.topics[0];
  return r.officeDirectory?.officeDetail?.name ?? (topic?.ancestors.length ? topic.name : fallback);
}
function serviceInfo(
  r: Extract<Result, { type: "detail" }>,
  place: string,
  site: string,
  en: boolean,
) {
  const title = `${r.name} · ${place} · ${site}`;
  const description =
    r.intro ||
    (en
      ? `${r.name} in ${place}. Service information and contacts.`
      : `${r.name} in ${place}. Informationen zur Leistung und zur zuständigen Stelle.`);
  return { title, description };
}
function detailLocation(r: Extract<Result, { type: "detail" }>): Params {
  return { area: r.canonicalArea, service: r.id, lang: r.language === "en" ? "en" : undefined };
}
function pageInfo(r: Result, p: Params) {
  const en = !!p.lang;
  const lang = p.lang ?? "de";
  const site = r.view.localized.name[lang];
  const place = r.view.areas[p.area ?? r.view.defaultAreaId] ?? "";
  if (r.type === "detail") {
    return serviceInfo(r, place, site, en);
  }
  if (r.type === "failure" || r.type === "invalid-area")
    return {
      title: en ? "Information unavailable" : "Auskunft nicht verfügbar",
      description: site,
    };
  return directoryInfo(r, p, lang, place, site);
}
function directoryInfo(r: Result, p: Params, lang: "de" | "en", place: string, site: string) {
  const en = lang === "en";
  const page = p.page ?? "start";
  const heading = headingFor(r, page, en);
  const suffix = catalogSuffix(page, p, en);
  const local = !!p.area && p.area !== r.view.defaultAreaId;
  const title = [heading, suffix, local ? place : "", site].filter(Boolean).join(" · ");
  const info = pageDescription(page, title, heading, en, place);
  if (page !== "start" || local) return info;
  return homeInfo(r.view.seo, lang, info);
}
function homeInfo(
  seo: Result["view"]["seo"],
  lang: "de" | "en",
  info: { title: string; description: string },
) {
  return {
    title: seo.title?.[lang] ?? info.title,
    description: seo.description?.[lang] ?? info.description,
  };
}
function pageDescription(page: Page, title: string, heading: string, en: boolean, place: string) {
  if (page === "hilfe")
    return {
      title,
      description: en
        ? "Find the right office, get help with online applications and accessibility, or report a problem."
        : "Finden Sie die zuständige Stelle, erhalten Sie Hilfe bei Online-Anträgen und Barrierefreiheit oder melden Sie einen Fehler.",
    };
  const body = en
    ? `Find public services, online applications and local contacts for ${place}.`
    : `Verwaltungsleistungen, Onlinedienste und zuständige Stellen für ${place} finden.`;
  const choosePlace = en
    ? "Choose the relevant municipality or district."
    : "Stadt, Gemeinde oder Ortsteil für Ihr Anliegen auswählen.";
  const text = page === "karte" || page === "orte" ? choosePlace : body;
  return { title, description: heading ? `${heading} · ${text}` : text };
}
export function statusOf(r: Result) {
  if (r.type === "invalid-area" || (r.type === "page" && r.officeDirectory?.officeMissing))
    return 404;
  if (r.type === "failure") return r.missing ? 404 : 503;
  return 200;
}
function eligible(r: Result, p: Params) {
  if (r.type === "detail") return !r.officePart.failure && !r.formPart.failure;
  return r.type === "page" && !p.ref && indexablePage(r, p);
}
type PageResult = Extract<Result, { type: "page" }>;
function indexablePage(r: PageResult, p: Params) {
  if (["konto", "suche", "impressum", "datenschutz", "barrierefreiheit"].includes(p.page ?? ""))
    return false;
  if (r.officeDirectory)
    return !r.officeDirectory.officeMissing && r.officeDirectory.officeTotal > 0;
  if (p.page === "privat" || p.page === "unternehmen") return r.topics.length > 0;
  if (p.page === "az") return r.catalog.items.length > 0;
  return true;
}
function normalized(r: Result, p: Params): Params {
  if (r.type === "detail") return detailLocation(r);
  const page = p.page ?? "start";
  const area = ["karte", "orte", "hilfe"].includes(page) ? undefined : r.area;
  if (r.type !== "page") return { page, area, lang: p.lang };
  return directoryLocation(r, p, page, area);
}
function directoryLocation(r: PageResult, p: Params, page: Page, area: string | undefined): Params {
  const dir = r.officeDirectory;
  if (dir) {
    if (dir.officeDetail) return { area, page, office: dir.officeDetail.id };
    return {
      area,
      page,
      letter: p.letter,
      offset: dir.officeOffset ? String(dir.officeOffset) : undefined,
    };
  }
  const topic = r.topics[0];
  if (topic) {
    return {
      area,
      page,
      topic: topic.ancestors.length ? topic.id : undefined,
      offset: topic.offset ? String(topic.offset) : undefined,
    };
  }
  if (page === "az")
    return {
      area,
      page,
      letter: p.letter,
      offset: r.catalog.offset ? String(r.catalog.offset) : undefined,
    };
  return { page, area, lang: p.lang };
}
export function seoHead(r: Result, p: Params) {
  const clean = normalized(r, p);

  const name = r.type === "detail" ? r.name : "";
  const canonical = r.origin + publicPath(r.view, clean, name);
  const info = pageInfo(r, clean);
  const description = info.description.replace(/\s+/g, " ").trim().slice(0, 200);
  const valid = eligible(r, p);
  const index = valid && !p.ref && r.indexable;
  const links = valid ? canonicalLinks(r, clean, canonical) : [];
  const og = valid ? openGraph(r, clean, canonical, info.title, description) : [];
  return {
    meta: [
      { title: info.title },
      { name: "description", content: description },
      { name: "robots", content: index ? "index,follow" : "noindex,follow" },
      ...og,
    ],
    links,
    scripts: valid
      ? [
          {
            type: "application/ld+json",
            children: machineData(r, clean, canonical, info.title, description),
          },
        ]
      : [],
  };
}
function canonicalLinks(r: Result, clean: Params, canonical: string) {
  const links = [{ rel: "canonical", href: canonical }];
  const alternates =
    r.type === "page" && !["az", "privat", "unternehmen", "behoerden"].includes(clean.page ?? "")
      ? [...r.view.presentation.languages, "x-default"].map((hrefLang) => ({
          rel: "alternate",
          hrefLang,
          href:
            r.origin + publicPath(r.view, { ...clean, lang: hrefLang === "en" ? "en" : undefined }),
        }))
      : [];
  return [...links, ...alternates];
}
function openGraph(
  r: Result,
  clean: Params,
  canonical: string,
  title: string,
  description: string,
) {
  const english = !!clean.lang;
  return [
    { property: "og:type", content: "website" },
    { property: "og:url", content: canonical },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:site_name", content: r.view.localized.name[clean.lang ?? "de"] },
    { property: "og:locale", content: english ? "en_GB" : "de_DE" },
    ...(r.view.presentation.hero
      ? [
          { property: "og:image", content: `${r.origin}${r.view.presentation.hero}` },
          {
            property: "og:image:alt",
            content: r.view.localized.name[clean.lang ?? "de"],
          },
        ]
      : []),
  ];
}
