import Ajv from "ajv/dist/2020.js";
import formats from "ajv-formats";
import schema from "../../contracts/v1/maps.json" with { type: "json" };
import sample from "./preview-geometry.json" with { type: "json" };

type Shape = (typeof sample.shapes)[number];
type Geometry = {
  viewBox: number[];
  credit: Omit<typeof sample.credit, "sources"> & { sources?: string };
  shapes: Shape[];
};
type Maps = {
  service?: "off" | "mapstick";
  style?: "standard" | "reduced";
  zoom?: number;
  geometry?: Geometry;
};

const ajv = new Ajv({ strict: true });
formats(ajv);
const valid = ajv.compile<Maps>(schema);

// Ausschließlich geschlossene Polygonzüge, keine SVG-Dokumente oder fremden Ressourcen.
function checkPolygon({ path, cx, cy, x, y, width, height }: Shape) {
  let inside = false;
  for (const ring of path.slice(1, -1).split("ZM")) {
    const coordinates = ring.split("L").map((pair) => {
      if (!/^-?\d{1,6}(?:\.\d{1,6})? -?\d{1,6}(?:\.\d{1,6})?$/.test(pair))
        throw new Error("Ungültige Polygonkoordinaten");
      const [px = Number.NaN, py = Number.NaN] = pair.split(" ").map(Number);
      if (px < x - 0.02 || px > x + width + 0.02 || py < y - 0.02 || py > y + height + 0.02)
        throw new Error("Gebietsgrenzen stimmen nicht mit der Geometrie überein");
      return { px, py };
    });
    let prev = coordinates.at(-1);
    if (!prev || coordinates.length < 3) throw new Error("Ungültige Gebietsfläche");
    for (const p of coordinates) {
      if (
        p.py > cy !== prev.py > cy &&
        cx < p.px + ((prev.px - p.px) * (cy - p.py)) / (prev.py - p.py)
      )
        inside = !inside;
      prev = p;
    }
  }
  if (!inside) throw new Error("Markierung liegt außerhalb des Gebiets");
}

function validate(geometry: Geometry, areas: Record<string, string>) {
  const [x = 0, y = 0, width = 0, height = 0] = geometry.viewBox;
  const ids = new Set<string>();
  for (const shape of geometry.shapes) {
    const label = areas[shape.id];
    if (
      !label ||
      ids.has(shape.id) ||
      !(label === shape.name || label.replace(/^(Gemeinde|Stadt) /, "") === shape.name)
    )
      throw new Error("Kartengebiet stimmt nicht mit der Ortsliste überein");
    if (
      shape.x < x ||
      shape.y < y ||
      shape.x + shape.width > x + width + 0.02 ||
      shape.y + shape.height > y + height + 0.02
    )
      throw new Error("Gebiet außerhalb des Kartenausschnitts");
    checkPolygon(shape);
    ids.add(shape.id);
  }
  return geometry;
}

export function geography(input: unknown, areas: Record<string, string>, preview: boolean) {
  const config = input === undefined ? {} : input;
  if (!valid(config)) throw new Error("Ungültige Kartenkonfiguration");
  const geometry = config.geometry ?? (preview ? sample : undefined);
  return {
    service: config.service ?? (preview ? "mapstick" : "off"),
    style: config.style ?? "standard",
    zoom: config.zoom ?? 15.6,
    geometry: geometry ? validate(geometry, areas) : null,
  } as const;
}
