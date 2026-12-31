import { pages } from "./parse-path";
import type { Params } from "./search-params";

type AreaView = { areas: Readonly<Record<string, string>>; defaultAreaId: string };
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
