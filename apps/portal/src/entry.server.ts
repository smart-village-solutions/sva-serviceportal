import { publicPath } from "./public-path";
import type { Result } from "./research";

type View = Result["view"];
function normalize(value: string) {
  return value.trim().normalize("NFC").toLocaleLowerCase("de");
}

function findArea(view: View, input: string) {
  if (!input || !view.presentation.features.location) return;
  if (Object.hasOwn(view.areas, input)) return input;
  const name = normalize(input);
  const matches = Object.entries(view.areas).filter(([, label]) => {
    const full = normalize(label);
    return (
      full === name || full.replace(/^(amt|gemeinde|stadt) /, "").replace(/ \(.+\)$/, "") === name
    );
  });
  return matches.length === 1 ? matches[0]?.[0] : undefined;
}

export async function entry(request: Request, view: View) {
  const headers = new Headers({
    "Cache-Control": "no-store",
    "Referrer-Policy": "no-referrer",
    "X-Robots-Tag": "noindex",
  });
  const fail = (status: number) => new Response("Ungültige Übergabe.", { status, headers });
  if (request.method !== "POST") {
    headers.set("Allow", "POST");
    return fail(405);
  }
  if (request.headers.get("content-type")?.split(";")[0] !== "application/x-www-form-urlencoded")
    return fail(415);
  const size = Number(request.headers.get("content-length"));
  if (!size || size > 1024) return fail(413);
  const data = new URLSearchParams(await request.text());
  for (const key of data.keys()) {
    if (!["ort", "leistung"].includes(key) || data.getAll(key).length !== 1) return fail(400);
  }
  const service = data.get("leistung") ?? undefined;
  if (service !== undefined && !/^\d{1,20}$/.test(service)) return fail(400);
  const area = findArea(view, data.get("ort")?.trim() ?? "");
  headers.set("Location", publicPath(view, { area, service }));
  return new Response(null, { status: 303, headers });
}
