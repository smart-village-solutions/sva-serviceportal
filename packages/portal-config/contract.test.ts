import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";
import Ajv from "ajv/dist/2020.js";
import formats from "ajv-formats";
import { expect, test } from "vitest";

function read(name: string) {
  return JSON.parse(
    readFileSync(new URL(`../../contracts/v1/${name}.json`, import.meta.url), "utf8"),
  );
}
const base = "https://portal.example/contracts/v1/";
const ajv = new Ajv({ strict: true });
formats(ajv);
for (const key of ["maps", "presentation", "config", "publish", "active", "error"])
  ajv.addSchema(read(key));
const valid = (name: string, data: unknown) => ajv.validate(`${base + name}.json`, data);
const local = read("examples/local");
const push = read("examples/push");
const active = read("examples/active");
test("Datei und Push enthalten denselben vollständigen Stand", () => {
  expect(valid("config", local)).toBe(true);
  expect(valid("publish", push)).toBe(true);
  expect(push.config).toEqual(local);
  expect(valid("active", active)).toBe(true);
  expect(valid("error", read("examples/rejected"))).toBe(true);
  expect(valid("config", read("examples/invalid-config"))).toBe(false);
  expect(valid("publish", read("examples/invalid-push"))).toBe(false);
});
test.each([
  { css: "body{}" },
  { discovery: { index: "yes" } },
  { discovery: { unknown: true } },
  { domains: [] },
  { domains: ["https://demo.example"] },
  { popularServiceIds: ["1", "1"] },
  { helpContact: { phone: "tel:123" } },
  { helpContact: { email: "x" } },
  { feedbackEmail: "x" },
  { offices: [] },
  { branding: { ...local.branding, primary: "red" } },
  { version: 0 },
])("Ungültige Änderung %j", (patch) => {
  expect(valid("config", { ...local, ...patch })).toBe(false);
});
test("OpenAPI bindet die Vertragsdateien und Fehlercodes", () => {
  const op = read("openapi").paths["/v1/portals/{portalId}/activation"].post;
  expect(op.requestBody.content["application/json"].schema.$ref).toBe("./publish.json");
  expect(op.responses[200].content["application/json"].schema.$ref).toBe("./active.json");
  for (const [status, code] of Object.entries({
    400: "invalid-request",
    401: "unauthorized",
    403: "forbidden",
    409: "conflict",
    422: "invalid-config",
    503: "unavailable",
  })) {
    const schema = op.responses[status].content["application/json"].schema;
    const check = ajv.compile({ $id: base + status, ...schema });
    expect(check({ code })).toBe(true);
    expect(check({ code: code === "conflict" ? "unavailable" : "conflict" })).toBe(false);
  }
});
// Referenzmodell für den Vertrag, kein produktiver Empfänger.
test("Ablehnung, Wiederholung und verspätete Lieferung", () => {
  let current: typeof push | undefined;
  const jobs = new Map<string, typeof push>();
  function send(input: typeof push) {
    if (!valid("publish", input)) return 422;
    const { jobId, config } = input;
    if (config.portalId !== "demo") return 403;
    if (
      current &&
      !isDeepStrictEqual(current, input) &&
      (jobs.has(jobId) || config.version <= current.config.version)
    )
      return 409;
    if (!jobs.has(jobId)) {
      jobs.set(jobId, input);
      current = input;
    }
    return { jobId, portalId: config.portalId, activeVersion: config.version };
  }
  expect(send(push)).toEqual(active);
  expect(send(structuredClone(push))).toEqual(active);
  expect(jobs.size).toBe(1);
  expect(send(read("examples/invalid-push"))).toBe(422);
  expect(send({ ...push, config: { ...local, portalId: "other" } })).toBe(403);
  const next = { ...push, config: { ...local, version: 3 } };
  expect(send(next)).toBe(409);
  expect(send({ ...next, jobId: crypto.randomUUID() })).toMatchObject({ activeVersion: 3 });
  expect(send(push)).toBe(409);
  expect(jobs.size).toBe(2);
});

test.each([
  { a: { lat: 52, lon: 12 } },
  { "7": { lat: 52 } },
  { "7": { lat: 12, lon: 52 } },
  { "7": { lat: 52, lon: 17 } },
  { "7": { lat: "52", lon: 12 } },
  { "7": { lat: 52, lon: 12, name: "Test" } },
])("Ungültige Koordinaten in Datei und Studio-Vertrag %j", (officeCoordinates) => {
  const config = { ...local, officeCoordinates };
  expect(valid("config", config)).toBe(false);
  expect(valid("publish", { ...push, config })).toBe(false);
});

test("Cache-Regeln gelten identisch für Datei und Veröffentlichung", () => {
  const config = { ...local, busCache: { enabled: true, servicesSeconds: 0, maxMiB: 8 } };
  expect(valid("config", config)).toBe(true);
  expect(valid("publish", { ...push, config })).toBe(true);
  for (const invalid of [
    { enabled: true, maxMiB: 0 },
    { enabled: true, searchSeconds: 5 },
    { enabled: true, ifErrorSeconds: -1 },
    { areasSeconds: 10 },
  ]) {
    expect(valid("config", { ...local, busCache: invalid })).toBe(false);
  }
});
