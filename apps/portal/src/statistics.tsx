import { useEffect, useRef } from "react";
import { usePortal } from "./navigation";
import { count } from "./usage";

function countResult(result: ReturnType<typeof usePortal>["result"], offset?: string) {
  if (result.type === "detail") count("service_view");
  if (result.type === "results" && !offset) {
    count("search");
    if (result.list.total === 0) count("search_empty");
  }
}
export function Statistics() {
  const { view, params, result, lang } = usePortal();
  const previous = useRef<{ area: string; lang: string; result: typeof result } | null>(null);
  useEffect(() => {
    const last = previous.current;
    if (last?.result === result && last.lang === lang) return;
    previous.current = { area: result.area, lang, result };
    if (!last) count("portal_open");
    else {
      if (last.area !== result.area && result.type !== "invalid-area") count("location_change");
      if (last.lang !== lang) count("language_change");
    }
    countResult(result, params.offset);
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
  const endpoint = view.analytics?.endpoint;
  const site = view.analytics?.siteId;
  const page = params.service ? "leistung" : params.office ? "behoerde" : (params.page ?? "start");
  const valid = result.type === "page" || result.type === "detail";
  useEffect(() => {
    if (!valid || !site || !endpoint || navigator.doNotTrack === "1") return;
    // Nur die Seitenart, keine Orts-, Such-, Dienst- oder sonstigen URL-Parameter.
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
  return null;
}
