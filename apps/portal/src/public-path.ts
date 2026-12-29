import type { Page, Params } from "./research";

type AreaView = { areas: Readonly<Record<string, string>>; defaultAreaId: string };
const pages: Record<Page, string> = {
  start: "",
  az: "leistungen",
  suche: "suche",
  karte: "karte",
  orte: "orte",
  behoerden: "behoerden",
  hilfe: "hilfe",
  konto: "konto",
  privat: "privat",
  unternehmen: "unternehmen",
  impressum: "impressum",
  datenschutz: "datenschutz",
  barrierefreiheit: "barrierefreiheit",
};
function slug(text: string) {
  return text
    .toLowerCase()
    .replaceAll("ß", "ss")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 90)
    .replace(/^-|-$/g, "");
}
function segment(id: string, text: string) {
  const label = slug(text);
  return label ? `${id}-${label}` : id;
}
export function publicPath(view: AreaView, p: Params, serviceName = "") {
  let path = `/${p.lang ?? "de"}/`;
  if (p.area && p.area !== view.defaultAreaId)
    path += `orte/${segment(p.area, view.areas[p.area] ?? "")}/`;
  if (p.service) return `${path}leistungen/${segment(p.service, serviceName)}/`;
  if (p.page && p.page !== "start") path += `${pages[p.page]}/`;
  return directoryPath(path, p);
}
function directoryPath(path: string, p: Params) {
  if (p.page === "behoerden" && p.office) return `${path}${p.office}/`;
  if ((p.page === "privat" || p.page === "unternehmen") && p.topic) path += `${p.topic}/`;
  if ((p.page === "az" || p.page === "behoerden") && p.letter) path += `${p.letter.toLowerCase()}/`;
  if (p.offset && ["az", "privat", "unternehmen", "behoerden"].includes(p.page ?? ""))
    path += `seite/${Number(p.offset) / 20 + 1}/`;
  return path;
}
const part = /^(\d{1,20})(?:-[a-z0-9-]{1,90})?$/;
export function parsePath(path: string): Params | undefined {
  if (!/^\/(de|en)\/([a-z0-9-]+\/)*$/.test(path)) return;
  const [language, ...tokens] = path.slice(1, -1).split("/");
  const p: Params = language === "en" ? { lang: "en" } : {};
  if (tokens[0] === "orte" && tokens[1]) {
    const area = part.exec(tokens[1])?.[1];
    if (!area) return;
    p.area = area;
    tokens.splice(0, 2);
  }
  if (!tokens.length) return p;
  const page = (Object.keys(pages) as Page[]).find((k) => pages[k] === tokens[0]);
  if (!page) return;
  tokens.shift();
  if (page === "behoerden" || page === "privat" || page === "unternehmen" || page === "az")
    return parseDirectory(tokens, { ...p, page });
  return tokens.length ? undefined : { ...p, page };
}
function parseDirectory(tokens: string[], p: Params) {
  const [first = ""] = tokens;
  const numeric = /^\d{1,20}$/.test(first);
  switch (p.page) {
    case "privat":
    case "unternehmen":
      if (numeric) p.topic = tokens.shift();
      break;
    case "behoerden":
      if (tokens.length === 1 && numeric) return { ...p, office: first };
      break;
    case "az": {
      const service = part.exec(first)?.[1];
      if (tokens.length === 1 && service) return { area: p.area, lang: p.lang, service };
      break;
    }
  }
  return parseCatalog(tokens, p);
}
function parseCatalog(tokens: string[], p: Params) {
  if ((p.page === "behoerden" || p.page === "az") && /^[a-z]$/.test(tokens[0] ?? ""))
    p.letter = tokens.shift()?.toUpperCase();
  if (!tokens.length) return p;
  if (tokens.length !== 2 || tokens[0] !== "seite" || !/^[1-9]\d{0,4}$/.test(tokens[1] ?? ""))
    return;
  const n = Number(tokens[1]);
  if (n < 2 || n > 50000) return;
  return { ...p, offset: String((n - 1) * 20) };
}
// Die interne Route bleibt für bestehende Links und die Suche erhalten.
export const rewrite = {
  input: ({ url }: { url: URL }) => {
    const params = parsePath(url.pathname);
    if (!params) return;
    const path = url.pathname;
    url.pathname = "/";
    url.search = "";
    for (const [k, v] of Object.entries(params)) if (v) url.searchParams.set(k, v);
    url.searchParams.set("publicPath", path);
    return url;
  },
  output: ({ url }: { url: URL }) => {
    const path = url.searchParams.get("publicPath");
    if (!path) return;
    url.searchParams.delete("publicPath");
    const params = parsePath(path);
    if (
      params &&
      url.pathname === "/" &&
      [...new Set([...url.searchParams.keys(), ...Object.keys(params)])].every(
        (k) => url.searchParams.get(k) === (params[k as keyof Params] ?? null),
      )
    ) {
      url.pathname = path;
      url.search = "";
    }
    return url;
  },
};
