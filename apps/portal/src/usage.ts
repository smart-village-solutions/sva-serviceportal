export const actions = [
  "portal_open",
  "service_view",
  "search",
  "search_empty",
  "location_change",
  "language_change",
  "online_click",
  "form_click",
  "feedback_open",
] as const;
type Action = (typeof actions)[number];

export function count(action: Action) {
  if (navigator.doNotTrack === "1") return;
  void fetch("/_usage", {
    method: "POST",
    headers: { "X-Portal-Action": action },
    credentials: "omit",
    cache: "no-store",
    mode: "same-origin",
    referrerPolicy: "no-referrer",
    redirect: "error",
    keepalive: true,
  }).catch(() => {});
}
