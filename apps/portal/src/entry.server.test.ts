import { expect, test } from "vitest";
import { entry } from "./entry.server";

const view = {
  areas: { "1": "Kreis", "2": "Stadt Lübben (Spreewald)", "3": "Amt Dorf", "4": "Gemeinde Dorf" },
  defaultAreaId: "1",
  presentation: { features: { location: true } },
} as unknown as Parameters<typeof entry>[1];
function post(body: string, size = body.length) {
  return entry(
    new Request("https://example.org/einstieg", {
      method: "POST",
      body,
      headers: {
        "content-type": "application/x-www-form-urlencoded; charset=UTF-8",
        "content-length": String(size),
      },
    }),
    view,
  );
}
test.each([
  ["ort=2", "/de/orte/2-stadt-lubben-spreewald/"],
  ["ort=+LU%CC%88BBEN+&leistung=42", "/de/orte/2-stadt-lubben-spreewald/leistungen/42/"],
  ["ort=Dorf", "/de/"],
  ["ort=Unbekannt", "/de/"],
  ["leistung=7", "/de/leistungen/7/"],
])("Sicherer Einstieg für %s", async (body, path) => {
  const response = await post(body);
  expect(response.status).toBe(303);
  expect(response.headers.get("location")).toBe(path);
  expect(response.headers.get("referrer-policy")).toBe("no-referrer");
  expect(response.headers.get("cache-control")).toBe("no-store");
});
test("Ungültige Übergaben bekommen kein Weiterleitungsziel", async () => {
  const url = "https://example.org/einstieg";
  expect((await entry(new Request(url), view)).status).toBe(405);
  expect((await entry(new Request(url, { method: "POST", body: "text" }), view)).status).toBe(415);
  expect((await post("ort=2", 1025)).status).toBe(413);
  expect((await post("")).status).toBe(413);
  for (const body of ["ort=2&ort=3", "url=https://example.com", "leistung=../", "leistung="]) {
    const response = await post(body);
    expect(response.status).toBe(400);
    expect(response.headers.has("location")).toBe(false);
  }
});
