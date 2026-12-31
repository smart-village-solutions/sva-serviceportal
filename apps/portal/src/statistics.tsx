import { useEffect, useRef } from "react";
import { usePageResult } from "./page-result";
import { count } from "./usage";

function countResult(result: ReturnType<typeof usePageResult>["result"], offset?: string) {
  if (result.type === "detail") count("service_view");
  if (result.type === "results" && !offset) {
    count("search");
    if (result.list.total === 0) count("search_empty");
  }
}
type Visit = { area: string; lang: string; result: ReturnType<typeof usePageResult>["result"] };
function countChanges(last: Visit | null, { result, lang }: Visit) {
  if (!last) count("portal_open");
  else {
    if (last.area !== result.area && result.type !== "invalid-area") count("location_change");
    if (last.lang !== lang) count("language_change");
  }
}
export function recordVisit(
  last: Visit | null,
  result: Visit["result"],
  lang: string,
  offset?: string,
) {
  if (last?.result === result && last.lang === lang) return last;
  const current = { area: result.area, lang, result };
  countChanges(last, current);
  countResult(result, offset);
  return current;
}
export function Statistics() {
  const { params, result, lang } = usePageResult();
  const previous = useRef<Visit | null>(null);
  useEffect(() => {
    previous.current = recordVisit(previous.current, result, lang, params.offset);
  }, [lang, result, params.offset]);
  useEffect(() => {
    function click(event: MouseEvent) {
      if (!(event.target instanceof Element)) return;
      if (event.target.closest(".service-actions a[href]")) count("online_click");
      if (event.target.closest("[data-forms] a[href]")) count("form_click");
      if (event.target.closest("a[data-feedback]")) count("feedback_open");
    }
    document.addEventListener("click", click);
    return () => document.removeEventListener("click", click);
  }, []);
  useMatomo();
  return null;
}
// Nur die Seitenart, keine Orts-, Such-, Dienst- oder sonstigen URL-Parameter.
function analyticsPage(params: ReturnType<typeof usePageResult>["params"]) {
  if (params.service) return "leistung";
  if (params.office) return "behoerde";
  return params.page ?? "start";
}
function useMatomo() {
  const { params, result, lang, view } = usePageResult();
  const endpoint = view.analytics?.endpoint;
  const site = view.analytics?.siteId;
  const page = analyticsPage(params);
  const valid = result.type === "page" || result.type === "detail";

  useEffect(() => {
    if (page === "konto" || !valid || !site || !endpoint || navigator.doNotTrack === "1") return;
    const body = new URLSearchParams({
      idsite: String(site),
      rec: "1",
      action_name: page,
      url: `${window.location.origin}/${lang}/${page}/`,
      send_image: "0",
    });
    void fetch(endpoint, {
      method: "POST",
      body,
      credentials: "omit",
      referrerPolicy: "no-referrer",
      redirect: "error",
      mode: "cors",
    }).catch(() => {});
  }, [valid, site, endpoint, page, lang]);
}
