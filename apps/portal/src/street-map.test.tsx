// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { StreetMap } from "./street-map";

const http = vi.fn<typeof fetch>();
const initialize = vi.fn(),
  remove = vi.fn(),
  marker = vi.fn();
let host: HTMLDivElement, root: Root;
let intersect: (visible: boolean) => void, loaded: () => void, failed: () => void;
let geography: { service: string; style: string; zoom: number };
let lang: string, empty: boolean;
vi.mock("./portal-settings", () => ({
  usePortalSettings: () => ({ view: { geography }, lang, t: (de: string) => de }),
}));
vi.mock("maplibre-gl", () => ({
  setWorkerUrl: vi.fn(),
  NavigationControl: class {},
  Marker: class {
    setLngLat(position: number[]) {
      marker(position);
      return this;
    }
    addTo() {}
  },
  Map: class {
    constructor(options: unknown) {
      initialize(options);
    }
    touchZoomRotate = { disableRotation: vi.fn() };
    addControl() {}
    once(_: string, callback: () => void) {
      loaded = callback;
    }
    on(_: string, callback: () => void) {
      failed = callback;
    }
    isStyleLoaded() {
      return true;
    }
    queryRenderedFeatures() {
      return empty ? [] : [{}];
    }
    remove = remove;
  },
}));
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("fetch", http);
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
        intersect = (visible) => callback([{ isIntersecting: visible }]);
      }
      observe = vi.fn();
      disconnect = vi.fn();
    },
  );
  host = document.createElement("div");
  root = createRoot(host);
  geography = { service: "on", style: "standard", zoom: 16 };
  lang = "de";
  empty = false;
});
afterEach(() => {
  act(() => root.unmount());
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});
async function render() {
  await act(async () => root.render(<StreetMap id="12" label="Amt" />));
}
async function start(exact: boolean) {
  http.mockResolvedValueOnce(Response.json({ lon: 12, lat: 52, exact }));
  await render();
  intersect(false);
  expect(http).not.toHaveBeenCalled();
  await act(async () => {
    intersect(true);
    await vi.dynamicImportSettled();
  });
  expect(http.mock.calls[0]?.[0]).toBe(`${location.origin}/office-map/12/point`);
  expect(initialize).toHaveBeenCalledOnce();
}
test("Genaue Lage zeigt erst bei Sichtbarkeit einen Marker und gibt die Karte wieder frei", async () => {
  await start(true);
  expect(marker).toHaveBeenCalledWith([12, 52]);
  expect(initialize).toHaveBeenCalledWith(
    expect.objectContaining({
      zoom: 16,
      locale: expect.objectContaining({ "Map.Title": "Karte · Amt" }),
    }),
  );
  act(() => loaded());
  expect(host.textContent).toContain("OpenStreetMap");
  expect(host.textContent).not.toContain("Ungefähre Lage");
  await act(async () => root.render(null));
  expect(remove).toHaveBeenCalledOnce();
});
test("Ungefähre Lage zeigt keine Hausnummern und keinen Marker", async () => {
  geography.style = "reduced";
  geography.zoom = 12;
  lang = "en";
  await start(false);
  act(() => loaded());
  expect(host.textContent).toContain("Ungefähre Lage");
  expect(marker).not.toHaveBeenCalled();
  const options = initialize.mock.calls[0]?.[0];
  expect(options.zoom).toBe(12);
  expect(options.style.layers.map((item: { id: string }) => item.id)).not.toContain("numbers");
  expect(options.locale["Map.Title"]).toBe("Map · Amt");
});
test.each(["load", "error"])("Leere Karte bei %s meldet Ausfall", async (event) => {
  await start(false);
  empty = true;
  act(() => (event === "load" ? loaded() : failed()));
  expect(host.textContent).toContain("nicht verfügbar");
  expect(host.querySelector("div[hidden]")).toBeTruthy();
});
test("Bei Zeitüberschreitung wird die laufende Standortanfrage abgebrochen", async () => {
  vi.useFakeTimers();
  http.mockReturnValueOnce(new Promise<Response>(() => {}));
  await render();
  act(() => intersect(true));
  expect(host.textContent).toContain("geladen");
  act(() => vi.advanceTimersByTime(15000));
  expect(http.mock.calls[0]?.[1]?.signal?.aborted).toBe(true);
  expect(host.textContent).toContain("nicht verfügbar");
});
test("Abgeschaltete Karte löst keinen Abruf aus", async () => {
  geography.service = "off";
  await render();
  expect(host.childElementCount).toBe(0);
  expect(http).not.toHaveBeenCalled();
});
