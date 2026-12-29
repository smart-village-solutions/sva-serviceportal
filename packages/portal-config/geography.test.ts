import { expect, test } from "vitest";
import { geography } from "./geography.ts";
import labels from "./preview-areas.json" with { type: "json" };

const areas = { "1": "Stadt Mitte", "2": "West" };
const shape = {
  id: "1",
  name: "Mitte",
  x: 0,
  y: 0,
  width: 100,
  height: 100,
  cx: 50,
  cy: 50,
  path: "M0 0L100 0L100 100L0 100Z",
};
const credit = {
  owner: "Kommune",
  year: 2026,
  url: "https://city.example",
  license: "CC0",
  licenseUrl: "https://city.example/license",
  changed: false,
};
const geometry = { viewBox: [0, 0, 100, 100], credit, shapes: [shape] };
test("Eine Installation ohne Geometrie enthält keine Karte einer anderen Kommune", () => {
  expect(geography(undefined, areas, false)).toEqual({
    geometry: null,
    style: "standard",
    service: "off",
    zoom: 15.6,
  });
  const preview = geography(undefined, labels, true);
  expect(preview.geometry?.shapes).toHaveLength(26);
  expect(preview.geometry?.credit.owner).toBe("BKG");
});
test("Ausschnitt, Quelle, Dienst und Stil werden pro Portal übernommen", () => {
  const config = { service: "mapstick", style: "reduced", zoom: 14.5, geometry };
  expect(geography(config, areas, false)).toEqual(config);
});
test.each([
  { service: "https://external.example" },
  { style: "unsafe" },
  { zoom: 30 },
  { geometry: { ...geometry, credit: { ...credit, url: "javascript:alert(1)" } } },
  { geometry: { ...geometry, viewBox: [0, 0, 10, 10] } },
  { geometry: { ...geometry, shapes: [shape, shape] } },
  { geometry: { ...geometry, shapes: [{ ...shape, id: "7" }] } },
  { geometry: { ...geometry, shapes: [{ ...shape, name: "Fremd" }] } },
  { geometry: { ...geometry, shapes: [{ ...shape, path: "M0 0L1 2Z" }] } },
  {
    geometry: {
      ...geometry,
      shapes: [{ ...shape, path: `${shape.path}M40 40L60 40L60 60L40 60Z` }],
    },
  },
  { geometry: { ...geometry, shapes: [{ ...shape, cx: 120 }] } },
])("Ungültige Kartenkonfiguration wird verworfen (%#)", (value) => {
  expect(() => geography(value, areas, false)).toThrow();
});
