import { usePortal } from "./portal-context";
import { publicPath } from "./public-path";
export function usePageResult() {
  const { params, result, t, lang, area } = usePortal();
  return { params, result, t, lang, area, view: result.view };
}

// Teilen und Fehlermeldung verweisen auf dieselbe öffentliche Adresse ohne Suchreferenz.
export function usePageResource() {
  const {
    result,
    view,
    area,
    params: { lang },
  } = usePageResult();
  if (result.type === "detail") {
    const path = publicPath(view, { area, lang, service: result.id }, result.name);
    return { kind: "service", target: result, url: new URL(path, result.origin).href } as const;
  }
  if (result.type !== "page") return null;
  const office = result.officeDirectory?.officeDetail;
  if (!office) return null;
  const path = publicPath(view, { area, lang, page: "behoerden", office: office.id });
  return { kind: "office", target: office, url: new URL(path, result.origin).href } as const;
}
