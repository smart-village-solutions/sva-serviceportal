import { publicPath } from "./public-path";
import type { Params, Result } from "./research";

type Detail = Extract<Result, { type: "detail" }>;
type Office = Detail["officePart"]["offices"][number];

function schedule(hours: string) {
  const days = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];
  const keys = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const rows = [];
  for (const text of hours.trim().split("\n")) {
    const m =
      /^([A-Za-z]+):?\s+([01]\d|2[0-3]):([0-5]\d)\s*(?:-|–|bis)\s*([01]\d|2[0-3]):([0-5]\d)(?: Uhr)?$/.exec(
        text.trim(),
      );
    if (!m) return;
    const day = keys[days.indexOf(m[1] ?? "")];
    if (!day) return;
    const opens = `${m[2]}:${m[3]}`,
      closes = `${m[4]}:${m[5]}`;
    if (opens >= closes) return;
    rows.push({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: `https://schema.org/${day}`,
      opens,
      closes,
    });
  }
  return rows;
}
function contactPoints(office: Office) {
  return office.contacts.flatMap(({ type, value, url }) => {
    const field = (
      { Telefon: "telephone", Fax: "faxNumber", Mail: "email", WWW: "url" } as Record<
        string,
        string
      >
    )[type];
    return field ? [{ "@type": "ContactPoint", [field]: type === "WWW" ? url : value }] : [];
  });
}
function officeEntity(o: Office, url: string) {
  const addresses = o.addresses.flatMap(({ visitAddress: a }) =>
    a
      ? [
          {
            "@type": "PostalAddress",
            addressLocality: a.city,
            postalCode: a.postcode || undefined,
            streetAddress: [a.street, a.house].filter(Boolean).join(" "),
          },
        ]
      : [],
  );
  const contacts = contactPoints(o);
  const location =
    addresses.length || o.point || o.hours
      ? {
          "@type": "Place",
          name: o.name,
          address: addresses.length ? addresses : undefined,
          geo: o.point
            ? { "@type": "GeoCoordinates", latitude: o.point.lat, longitude: o.point.lon }
            : undefined,
          openingHoursSpecification: schedule(o.hours),
        }
      : undefined;
  return {
    "@type":
      /^(Landkreis|Stadtverwaltung|Gemeindeverwaltung|Landesamt|Bundesamt|Landratsamt|Finanzamt|Amtsgericht|Bürgeramt)\b/i.test(
        o.name,
      )
        ? "GovernmentOrganization"
        : "Organization",
    "@id": `${url}#stelle-${o.id}`,
    name: o.name,
    contactPoint: contacts.length ? contacts : undefined,
    location,
  };
}
function serviceEntity(r: Detail, url: string) {
  const providers = r.officePart.offices.filter(
    (o) => o.addresses.length || o.contacts.some((c) => c.type !== "WWW") || o.hours,
  );
  return {
    "@type": "GovernmentService",
    "@id": `${url}#leistung`,
    url,
    name: r.name,
    identifier: r.id,
    description: r.intro || undefined,
    areaServed: { "@type": "AdministrativeArea", name: r.view.areas[r.canonicalArea] },
    provider: providers.length ? providers.map((o) => officeEntity(o, url)) : undefined,
    availableChannel: r.actions.length
      ? r.actions.map((a) => ({
          "@type": "ServiceChannel",
          name: a.name,
          serviceUrl: new URL(a.url, url).href,
        }))
      : undefined,
  };
}
function listRows(r: Extract<Result, { type: "page" }>, p: Params) {
  return (
    r.officeDirectory?.officeItems ??
    r.topics[0]?.items ??
    (p.page === "az" ? r.catalog.items : r.popular)
  );
}
function listEntity(r: Result, p: Params) {
  if (r.type === "page" && r.officeDirectory?.officeDetail)
    return officeEntity(r.officeDirectory.officeDetail, r.origin + publicPath(r.view, p));
  if (
    r.type !== "page" ||
    (p.page && !["az", "behoerden", "privat", "unternehmen", "start"].includes(p.page))
  )
    return;
  const rows = listRows(r, p);
  if (!rows.length) return;
  return {
    "@type": "ItemList",
    itemListElement: rows.map((entry, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: entry.name,
      url:
        r.origin +
        publicPath(
          r.view,
          r.officeDirectory
            ? { area: r.area, page: "behoerden", office: entry.id }
            : { area: r.area, service: entry.id },
          entry.name,
        ),
    })),
  };
}
function breadcrumbs(r: Result, p: Params, url: string, title: string, site: string, root: string) {
  const crumbs = [{ name: site, item: root }];
  if (r.type === "detail")
    crumbs.push({
      name: p.lang ? "Services A–Z" : "Leistungen A–Z",
      item: r.origin + publicPath(r.view, { area: r.canonicalArea, lang: p.lang, page: "az" }),
    });
  if (url !== root) crumbs.push({ name: r.type === "detail" ? r.name : title, item: url });
  return crumbs;
}
export function machineData(r: Result, p: Params, url: string, title: string, description: string) {
  const language = p.lang ?? "de";
  const root = r.origin + publicPath(r.view, { lang: p.lang });
  const site = r.view.localized.name[language];
  const crumbs = breadcrumbs(r, p, url, title, site, root);
  const page = {
    "@type": "WebPage",
    url,
    name: title,
    description,
    inLanguage: r.type === "detail" ? r.language : language,
    dateModified: r.type === "detail" ? r.updated || undefined : undefined,
    isPartOf: { "@type": "WebSite", url: root, name: site },
    mainEntity: r.type === "detail" ? serviceEntity(r, url) : listEntity(r, p),
    breadcrumb:
      crumbs.length > 1
        ? {
            "@type": "BreadcrumbList",
            itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, ...c })),
          }
        : undefined,
  };
  return JSON.stringify({ "@context": "https://schema.org", ...page }).replaceAll(
    "<",
    String.raw`\u003c`,
  );
}
