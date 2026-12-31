import type { StyleSpecification } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

const source = "openmaptiles";

function backgroundLayers(): StyleSpecification["layers"] {
  return [
    { id: "paper", type: "background", paint: { "background-color": "#f2f1e9" } },
    {
      id: "green",
      type: "fill",
      source,
      "source-layer": "landcover",
      paint: { "fill-color": "#d6e8cd" },
    },
    {
      id: "park",
      type: "fill",
      source,
      "source-layer": "park",
      paint: { "fill-color": "#cee4be" },
    },
    {
      id: "water",
      type: "fill",
      source,
      "source-layer": "water",
      paint: { "fill-color": "#a8d7ee" },
    },
    {
      id: "blocks",
      type: "fill",
      source,
      "source-layer": "building",
      paint: { "fill-color": "#d5cdc1", "fill-outline-color": "#c3baae" },
    },
  ];
}
function roadLayers(): StyleSpecification["layers"] {
  return [
    {
      id: "edges",
      type: "line",
      source,
      "source-layer": "transportation",
      paint: {
        "line-color": "#d3cfc6",
        "line-width": [
          "match",
          ["get", "class"],
          ["path", "track"],
          2,
          ["primary", "secondary", "tertiary"],
          11,
          7,
        ],
      },
    },
    {
      id: "roads",
      type: "line",
      source,
      "source-layer": "transportation",
      paint: {
        "line-color": ["match", ["get", "class"], ["rail", "transit"], "#adaaa4", "#ffffff"],
        "line-width": [
          "match",
          ["get", "class"],
          ["path", "track"],
          1,
          ["primary", "secondary", "tertiary"],
          9,
          5,
        ],
      },
    },
  ];
}
function labelLayers(): StyleSpecification["layers"] {
  const font = ["Noto Sans Regular"];

  return [
    {
      id: "labels",
      type: "symbol",
      source,
      "source-layer": "transportation_name",
      layout: {
        "symbol-placement": "line",
        "text-field": ["get", "name"],
        "text-font": font,
        "text-size": 12,
        "symbol-spacing": 105,
        "text-max-angle": 55,
      },
      paint: { "text-color": "#25465a", "text-halo-color": "#fff", "text-halo-width": 1.6 },
    },
    {
      id: "numbers",
      type: "symbol",
      source,
      "source-layer": "housenumber",
      minzoom: 16,
      layout: { "text-field": ["get", "housenumber"], "text-font": font, "text-size": 10 },
      paint: { "text-color": "#524c43", "text-halo-color": "#fff", "text-halo-width": 1 },
    },
  ];
}
export function style(base: string, reduced: boolean): StyleSpecification {
  const spec: StyleSpecification = {
    version: 8,
    glyphs: `${base}/font/{fontstack}/{range}`,
    sources: {
      openmaptiles: {
        type: "vector",
        tiles: [`${base}/tile/{z}/{x}/{y}`],
        minzoom: 12,
        maxzoom: 14,
      },
    },
    layers: [...backgroundLayers(), ...roadLayers(), ...labelLayers()],
  };
  if (reduced)
    spec.layers = spec.layers.filter(
      (layer) => !["green", "park", "blocks", "numbers"].includes(layer.id),
    );
  return spec;
}
