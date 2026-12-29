import { PMTiles } from "pmtiles";
import { z } from "zod";

const origin = "https://mapstick.smart-village.app";
const archive = new PMTiles(`${origin}/data/region.pmtiles`);
type Address = { street: string; house: string; postcode: string; city: string };
type Point = { lon: number; lat: number; exact: boolean };
type LocationSource = Address | Pick<Point, "lat" | "lon">;
type Scope = { portalId: string; version: number };
const scopeKey = ({ portalId, version }: Scope) => `${portalId}:${version}`;
type Entry = {
  scope: string;
  source: LocationSource;
  host: string;
  point?: Promise<Point | null>;
  until: number;
};
const entries = new Map<string, Entry>();

export function registerMap(source: LocationSource, host: string, view: Scope) {
  const scope = scopeKey(view);
  const key = JSON.stringify(source);
  for (const [id, item] of entries)
    if (item.host !== host) continue;
    else if (item.scope !== scope) entries.delete(id);
    else if (JSON.stringify(item.source) === key) return id;
  if (entries.size >= 512) entries.delete(entries.keys().next().value ?? "");
  const id = crypto.randomUUID();
  entries.set(id, { source, host, scope, until: 0 });
  return id;
}
const feature = z.object({
  geometry: z.object({
    type: z.literal("Point"),
    coordinates: z.tuple([z.number().min(5).max(16), z.number().min(47).max(56)]),
  }),
  properties: z.object({
    countrycode: z.literal("DE"),
    type: z.string(),
    city: z.string(),
    postcode: z.string(),
    name: z.string().optional(),
    street: z.string().optional(),
    housenumber: z.string().optional(),
  }),
});
const norm = (s = "") => s.toLowerCase().replace(/\s+/g, "");
const town = (s: string) => s.replace(/,\s*(Stadt|Gemeinde)$/i, "");

export function selectPoint(a: Address, data: unknown): Point | null {
  const houses = new Map<string, Point>();
  const streets: Point[] = [];
  for (const raw of z.object({ features: z.array(z.unknown()) }).parse(data).features) {
    const f = feature.safeParse(raw);
    if (!f.success) continue;
    const {
      properties: p,
      geometry: {
        coordinates: [lon, lat],
      },
    } = f.data;
    if (p.postcode !== a.postcode || norm(p.city) !== norm(town(a.city))) continue;
    if (
      p.type === "house" &&
      a.house &&
      norm(p.street) === norm(a.street) &&
      norm(p.housenumber) === norm(a.house)
    )
      houses.set(`${lon},${lat}`, { lon, lat, exact: true });
    if (p.type === "street" && norm(p.name) === norm(a.street))
      streets.push({ lon, lat, exact: false });
  }
  return houses.size === 1 ? (houses.values().next().value ?? null) : (streets[0] ?? null);
}
async function resource(path: string) {
  const response = await fetch(origin + path, {
    redirect: "error",
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw Error("Karte nicht verfügbar");
  return response;
}
async function locate(a: Address) {
  const q = `${a.street} ${a.house}, ${a.postcode} ${town(a.city)}`;
  const response = await resource(`/api/?limit=5&q=${encodeURIComponent(q)}`);
  return selectPoint(a, await response.json());
}
const missing = () => new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
const protobuf = (body: BodyInit) =>
  new Response(body, {
    headers: { "Content-Type": "application/x-protobuf", "Cache-Control": "private, no-store" },
  });
async function tile(point: Point, z: number, x: number, y: number) {
  if (z < 12 || z > 14) return missing();
  const n = 2 ** z;
  const col = ((point.lon + 180) / 360) * n;
  const row = ((1 - Math.asinh(Math.tan((point.lat * Math.PI) / 180)) / Math.PI) / 2) * n;
  if (Math.abs(x - col) > 5 || Math.abs(y - row) > 5) return missing();
  const data = await archive.getZxy(z, x, y, AbortSignal.timeout(8000));
  return protobuf(data ? new Uint8Array(data.data) : new Uint8Array());
}
async function serve(point: Point, path: string) {
  if (path === "point") return Response.json(point, { headers: { "Cache-Control": "no-store" } });
  const font = /^font\/Noto(?:%20| )Sans(?:%20| )Regular\/(\d{1,5})-(\d{1,5})$/.exec(path);
  if (
    font &&
    Number(font[1]) % 256 === 0 &&
    Number(font[2]) === Number(font[1]) + 255 &&
    Number(font[2]) <= 65535
  ) {
    const response = await resource(`/fonts/Noto%20Sans%20Regular/${font[1]}-${font[2]}.pbf`);
    return protobuf(await response.arrayBuffer());
  }
  const parts = /^tile\/(\d{2})\/(\d{1,5})\/(\d{1,5})$/.exec(path);
  return parts ? tile(point, Number(parts[1]), Number(parts[2]), Number(parts[3])) : missing();
}
function resolvePoint(entry: Entry): Point | Promise<Point | null> {
  if ("lat" in entry.source) return { ...entry.source, exact: true };
  if (!entry.point || entry.until < Date.now()) {
    entry.until = Date.now() + 3600000;
    entry.point = locate(entry.source).catch(() => {
      entry.until = Date.now() + 30000;
      return null;
    });
  }
  return entry.point;
}
export async function mapResponse(request: Request, view: Scope) {
  const match = /^\/office-map\/([a-f0-9-]+)\/(point|(?:tile|font)\/.+)$/.exec(
    new URL(request.url).pathname,
  );
  const entry = entries.get(match?.[1] ?? "");
  if (
    request.method !== "GET" ||
    !entry ||
    entry.scope !== scopeKey(view) ||
    entry.host !== request.headers.get("host")
  )
    return missing();
  try {
    const point = await resolvePoint(entry);
    return point ? await serve(point, match?.[2] ?? "") : missing();
  } catch {
    return new Response(null, { status: 503 });
  }
}
