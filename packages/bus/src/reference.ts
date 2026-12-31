import { createHash } from "node:crypto";
import { BusError, type createBus } from "./index.server.ts";

type Client = ReturnType<typeof createBus>;
type Identity = { area: string; service: string };
type Reference = Identity & {
  title: string;
  offices: string[];
  labels: string;
  links: string;
};
type Result =
  | { status: "ok" }
  | { status: "changed"; fields: string[] }
  | { status: "unavailable"; reason: BusError["kind"] };

// Die Prüfsumme benötigt dieselbe UTF-16-Reihenfolge auf allen Systemen.
function compareText(a: string, b: string) {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}
function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value)
        .sort(([a], [b]) => compareText(a, b))
        .map(([k, v]) => [k, canonical(v)]),
    );
  return value;
}
function fingerprint(rows: unknown[]) {
  const lines = rows.map((row) => JSON.stringify(canonical(row))).sort(compareText);
  return createHash("sha256").update(JSON.stringify(lines)).digest("hex");
}
export async function inspectCase(bus: Client, { area, service }: Identity): Promise<Reference> {
  const detail = await bus.service(service, area);
  const offices = await bus.offices(service, area, 0, 100);
  const forms = await bus.forms(service, area, 0, 100);
  if (offices.total !== offices.items.length || forms.total !== forms.items.length)
    throw new BusError("invalid-response");
  const links = [
    ...(detail.onlineServices ?? []).map((x) => [
      "online",
      x.name,
      x.url,
      x.configurationParameters,
    ]),
    ...(detail.textBlocks ?? []).flatMap((x) =>
      Array.isArray(x.externalLinks) ? x.externalLinks.map((link) => ["text", x.type, link]) : [],
    ),
    ...forms.items.flatMap((x) => (x.links ?? []).map((link) => ["form", x.id, x.name, link.url])),
    ...offices.items.flatMap((x) =>
      (x.communications ?? [])
        .filter((c) => typeof c.value === "string" && /^https?:/i.test(c.value))
        .map((c) => ["office", x.id, c.value]),
    ),
  ];
  return {
    area,
    service,
    title: fingerprint([detail.name]),
    offices: offices.items.map((x) => x.id).sort(),
    labels: fingerprint(offices.items.map((x) => [x.id, x.name])),
    links: fingerprint(links),
  };
}
export async function compareCase(bus: Client, expected: Reference): Promise<Result> {
  try {
    const current = await inspectCase(bus, expected);
    const fields: string[] = [];
    if (current.title !== expected.title) fields.push("Leistungsbezeichnung");
    if (current.offices.join() !== expected.offices.join()) fields.push("Zuständigkeit");
    else if (current.labels !== expected.labels) fields.push("Stellenbezeichnung");
    if (current.links !== expected.links) fields.push("Verweise");
    return fields.length ? { status: "changed", fields } : { status: "ok" };
  } catch (error) {
    return { status: "unavailable", reason: error instanceof BusError ? error.kind : "transport" };
  }
}
export function message(result: Result) {
  if (result.status === "ok") return "OK";
  if (result.status === "changed")
    return `Fachliche Abweichung prüfen · ${result.fields.join(", ")}`;
  return `Technische Störung · ungeprüft · ${result.reason}`;
}
