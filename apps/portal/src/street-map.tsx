/// <reference types="vite/client" />

import type { Map as StreetView } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { useEffect, useRef, useState } from "react";
import { usePortalSettings } from "./portal-settings";

type MapStatus = "loading" | "street" | "exact" | "failed";
export function MapCaption({ status }: Readonly<{ status: MapStatus }>) {
  const { t } = usePortalSettings();
  return (
    <figcaption>
      {status === "loading" && t("Karte wird geladen …", "Loading map …")}
      {status === "failed" && t("Karte nicht verfügbar.", "Map unavailable.")}
      {status === "street" && (
        <>
          {t(
            "Ungefähre Lage · Hausnummer nicht eindeutig.",
            "Approximate street location · House number uncertain.",
          )}
          <br />
        </>
      )}
      {(status === "exact" || status === "street") && (
        <>
          <a href="https://www.openmaptiles.org/" rel="noreferrer">
            © OpenMapTiles
          </a>{" "}
          ·{" "}
          <a href="https://www.openstreetmap.org/copyright" rel="noreferrer">
            © OpenStreetMap contributors
          </a>
        </>
      )}
    </figcaption>
  );
}

type MapSettings = { base: string; label: string; lang: string; mapStyle: string; zoom: number };
async function startMap(
  element: HTMLDivElement,
  signal: AbortSignal,
  { base, label, lang, mapStyle, zoom }: MapSettings,
) {
  const response = await fetch(`${base}/point`, { signal });
  if (!response.ok) throw new Error("Karte nicht verfügbar");
  const { lon, lat, exact } = await response.json();
  const [{ Map: LibreMap, NavigationControl, Marker, setWorkerUrl }, { style }] = await Promise.all(
    [import("maplibre-gl"), import("./street-style")],
  );
  if (signal.aborted) return;
  setWorkerUrl(workerUrl);

  const map = new LibreMap({
    container: element,
    style: style(base, mapStyle === "reduced"),
    center: [lon, lat],
    zoom: exact ? zoom : Math.max(12, zoom - 1),
    minZoom: 12,
    maxZoom: 18,
    maxBounds: [
      [lon - 0.04, lat - 0.025],
      [lon + 0.04, lat + 0.025],
    ],
    attributionControl: false,
    scrollZoom: true,
    dragRotate: false,
    touchPitch: false,
    cooperativeGestures: true,
    locale:
      lang === "de"
        ? {
            "Map.Title": `Karte · ${label}`,
            "Marker.Title": "Standort",
            "NavigationControl.ZoomIn": "Vergrößern",
            "NavigationControl.ZoomOut": "Verkleinern",
            "CooperativeGesturesHandler.WindowsHelpText": "Mit Strg und Mausrad zoomen",
            "CooperativeGesturesHandler.MacHelpText": "Mit ⌘ und Mausrad zoomen",
            "CooperativeGesturesHandler.MobileHelpText": "Karte mit zwei Fingern verschieben",
          }
        : { "Map.Title": `Map · ${label}` },
  });
  map.touchZoomRotate.disableRotation();
  map.addControl(new NavigationControl({ showCompass: false }), "top-right");
  if (exact)
    new Marker({
      color: getComputedStyle(element).getPropertyValue("--primary").trim(),
      scale: 0.9,
    })
      .setLngLat([lon, lat])
      .addTo(map);

  return { map, exact };
}
function observeMap(
  container: HTMLDivElement,
  settings: MapSettings,
  setStatus: (value: MapStatus) => void,
) {
  setStatus("loading");
  const controller = new AbortController();
  const { signal } = controller;
  let map: StreetView | undefined;
  const fail = () => {
    if (signal.aborted) return;
    clearTimeout(timer);
    controller.abort();
    setStatus("failed");
  };

  async function start(element: HTMLDivElement) {
    const loaded = await startMap(element, signal, settings);
    if (!loaded) return;
    if (signal.aborted) {
      loaded.map.remove();
      return;
    }
    map = loaded.map;
    const { exact } = loaded;
    map.once("load", () => {
      clearTimeout(timer);
      if (!map?.queryRenderedFeatures().length) return fail();
      if (!signal.aborted) setStatus(exact ? "exact" : "street");
    });
    map.on("error", () => {
      if (map?.isStyleLoaded() && !map.queryRenderedFeatures().length) fail();
    });
  }
  let timer: number | undefined;
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      timer = window.setTimeout(fail, 15000);
      start(container).catch(fail);
    },
    { rootMargin: "200px" },
  );
  observer.observe(container);
  return () => {
    observer.disconnect();
    clearTimeout(timer);
    controller.abort();
    map?.remove();
  };
}
export function StreetMap({ id, label }: Readonly<{ id: string; label: string }>) {
  const { lang, view } = usePortalSettings();

  const { style: mapStyle, zoom, service } = view.geography;
  const ref = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<MapStatus>("loading");
  useEffect(() => {
    const container = ref.current;
    if (!container || service === "off") return;
    const base = `${location.origin}/office-map/${id}`;
    return observeMap(container, { base, label, lang, mapStyle, zoom }, setStatus);
  }, [id, label, lang, mapStyle, zoom, service]);
  if (service === "off") return null;
  return (
    <figure className="office-map street-map">
      <div ref={ref} hidden={status === "failed"} />
      <MapCaption status={status} />
    </figure>
  );
}
