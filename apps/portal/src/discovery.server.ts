import { collectPages } from "@sva/bus/pages";
import { publicPath } from "./public-path";
import type { portalContext } from "./registry.server";
import type { Params } from "./search-params";

type Context = ReturnType<typeof portalContext>;
export function robots(ctx: Pick<Context, "origin" | "indexable" | "discovery">) {
  const rules = (agent: string, allow: boolean) =>
    `User-agent: ${agent}\n${allow ? "Allow: /\nDisallow: /office-map/\nDisallow: /_server/" : "Disallow: /"}\n`;
  return [
    rules("*", ctx.indexable),
    rules("OAI-SearchBot", ctx.indexable && ctx.discovery.chatgptSearch !== false),
    rules("GPTBot", ctx.indexable && ctx.discovery.gptBot === true),
    ctx.indexable ? `Sitemap: ${ctx.origin}/sitemap.xml\n` : "",
  ].join("\n");
}
function guide({ view, origin }: Context) {
  return [
    `# ${view.name}`,
    "",
    "> Öffentliche Verwaltungsleistungen für Bürgerinnen, Bürger und Unternehmen. Für die Zuständigkeit ist der gewählte Ort maßgeblich.",
    "",
    "## Verzeichnis",
    "",
    `- [Startseite](${origin}/de/)`,
    ...(view.presentation.features.location ? [`- [Ortsauswahl](${origin}/de/orte/)`] : []),
    `- [Leistungen A–Z](${origin}/de/leistungen/)`,
    `- [Hilfe](${origin}/de/hilfe/)`,
    `- [Sitemap](${origin}/sitemap.xml)`,
    "",
  ].join("\n");
}
function xml(url: string) {
  return `<url><loc>${url.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")}</loc></url>`;
}
function addLocations(view: Context["view"], add: (params: Params) => void) {
  const root = view.defaultAreaId;
  const { features } = view.presentation;
  for (const area of Object.keys(view.areas)) {
    if (!features.location || area === root) continue;
    add({ area });
    add({ area, page: "az" });
  }
  if (features.offices) add({ page: "behoerden" });
}
async function sitemap({ view, origin, connect }: Context) {
  const root = view.defaultAreaId;
  const urls = new Set<string>();
  const add = (p: Params, name = "") => urls.add(origin + publicPath(view, p, name));
  addGeneral(view, add);
  const { features } = view.presentation;
  addLocations(view, add);
  if (view.locationPolicy !== "before-search") {
    if (features.topics) {
      add({ page: "privat" });
      add({ page: "unternehmen" });
    }
    const bus = connect();
    const rows = await collectPages((offset) => bus.catalog(root, offset, 500));
    if (rows.length) add({ page: "az" });
    for (const { id, name } of rows) add({ service: id }, name);
  }
  if (urls.size > 50000) throw new Error("Sitemap zu groß");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...urls].map(xml).join("\n")}\n</urlset>`;
}
const cache = new Map<string, { until: number; body: Promise<string> }>();
function cachedSitemap(ctx: Context) {
  const key = JSON.stringify([ctx.origin, ctx.view.portalId, ctx.view.version]);
  const old = cache.get(key);
  if (old && old.until > Date.now()) return old.body;
  if (cache.size >= 64) cache.delete(cache.keys().next().value ?? "");
  const body = sitemap(ctx).catch((error) => {
    cache.delete(key);
    throw error;
  });
  cache.set(key, { until: Date.now() + 3600000, body });
  return body;
}
export async function discoveryFile(path: string, ctx: Context) {
  const headers = {
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  };
  if (path === "/robots.txt") return new Response(robots(ctx), { headers });
  if (path === "/llms.txt")
    return ctx.discovery.llmsTxt
      ? new Response(guide(ctx), { headers })
      : new Response(null, { status: 404 });
  try {
    const body = await cachedSitemap(ctx);
    return new Response(body, {
      headers: { ...headers, "Content-Type": "application/xml; charset=utf-8" },
    });
  } catch {
    return new Response(null, {
      status: 503,
      headers: { "Retry-After": "120", "Cache-Control": "no-store" },
    });
  }
}

function addGeneral(view: Context["view"], add: (p: Params) => unknown) {
  const { features, languages } = view.presentation;
  for (const locale of languages) {
    const lang = locale === "de" ? undefined : locale;
    if (features.map) add({ page: "karte", lang });
    if (features.location) add({ page: "orte", lang });
    add({ page: "hilfe", lang });
    if (view.locationPolicy !== "before-search") add({ lang });
  }
}
