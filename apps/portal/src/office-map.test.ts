import { expect, test, vi } from "vitest";
import { mapResponse, registerMap, selectPoint } from "./office-map.server";

const scope = { portalId: "one", version: 1 };
const address = {
  street: "Musterweg",
  house: "7 b",
  city: "Musterstadt, Stadt",
  postcode: "12345",
};
function hit(lon: number, properties: Record<string, string> = {}) {
  return {
    geometry: { type: "Point", coordinates: [lon, 52] },
    properties: {
      countrycode: "DE",
      type: "house",
      street: "Musterweg",
      housenumber: "7B",
      city: "Musterstadt",
      postcode: "12345",
      ...properties,
    },
  };
}
test("Pin nur für den eindeutigen Standort", () => {
  expect(
    selectPoint(address, {
      features: [hit(12), hit(13, { postcode: "12346" }), hit(14, { housenumber: "7" })],
    }),
  ).toEqual({ lon: 12, lat: 52, exact: true });
  expect(selectPoint(address, { features: [hit(12), hit(13)] })).toBeNull();
});
test("Straße ohne passende Hausnummer bleibt unmarkiert", () => {
  expect(
    selectPoint(address, { features: [hit(12, { type: "street", name: "Musterweg" })] }),
  ).toEqual({ lon: 12, lat: 52, exact: false });
  expect(selectPoint(address, { features: [hit(12, { city: "Anderswo" })] })).toBeNull();
});
test("Kartenkennung ist an die Portal-Domain gebunden", async () => {
  const id = registerMap(address, "a.example", scope);
  const r = await mapResponse(
    new Request(`https://b.example/office-map/${id}/point`, { headers: { host: "b.example" } }),
    scope,
  );
  expect(r.status).toBe(404);
});

test("Manuelle Koordinaten liefern einen exakten Pin ohne Adresssuche", async () => {
  const host = "manual.example";
  const point = { lat: 52.511111, lon: 12.345678 };
  const id = registerMap(point, host, scope);
  expect(id).not.toBe(registerMap(address, host, scope));
  expect(id).not.toBe(registerMap({ ...point, lat: 52.511112 }, host, scope));
  const response = await mapResponse(
    new Request(`https://${host}/office-map/${id}/point`, { headers: { host } }),
    scope,
  );
  expect(await response.json()).toEqual({ ...point, exact: true });
});

test("Eine Kartenkennung wird nach Versions- oder Portalwechsel abgewiesen", async () => {
  const host = "same.example";
  const source = { lat: 52, lon: 12 };
  const id = registerMap(source, host, scope);
  const request = new Request(`https://${host}/office-map/${id}/point`, { headers: { host } });
  for (const view of [
    { ...scope, version: 2 },
    { ...scope, portalId: "two" },
  ]) {
    expect((await mapResponse(request, view)).status).toBe(404);
  }
  expect(registerMap(source, host, { ...scope, version: 2 })).not.toBe(id);
  expect((await mapResponse(request, scope)).status).toBe(404);
});

test("Parallele Kartenabrufe teilen eine Suche und erholen sich nach einem Ausfall", async ({
  onTestFinished,
}) => {
  const host = "retry.example";
  const id = registerMap(address, host, scope);
  const read = (path = "point") =>
    mapResponse(
      new Request(`https://${host}/office-map/${id}/${path}`, { headers: { host } }),
      scope,
    );
  const fetchPoint = vi
    .fn()
    .mockRejectedValueOnce(Error("offline"))
    .mockResolvedValueOnce(Response.json({ features: [hit(12)] }));
  vi.stubGlobal("fetch", fetchPoint);
  const time = vi.spyOn(Date, "now").mockReturnValue(100000);
  onTestFinished(() => {
    time.mockRestore();
    vi.unstubAllGlobals();
  });
  const pair = await Promise.all([read(), read()]);
  expect(pair.map((r) => r.status)).toEqual([404, 404]);
  expect(fetchPoint).toHaveBeenCalledTimes(1);
  time.mockReturnValue(131000);
  expect(await (await read()).json()).toEqual({ lon: 12, lat: 52, exact: true });
  expect((await read("tile/11/0/0")).status).toBe(404);
  expect((await read("tile/14/0/0")).status).toBe(404);
  expect(fetchPoint).toHaveBeenCalledTimes(2);
});
