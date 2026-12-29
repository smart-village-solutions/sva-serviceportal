import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { OfficeRows } from "./detail";
import { Context } from "./navigation";
import {
  loadPortal,
  type Params,
  type Result,
  remember,
  sameCatalogContext,
  trackLetter,
} from "./research";
import { seoHead, statusOf } from "./seo";
import { Content } from "./views";

// Nur den Transport ersetzen. Die Handler laufen mit den echten Validatoren und dem Fixture-BUS.
vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => ({
    validator: (schema: { parse: (input: unknown) => unknown }) => ({
      handler:
        (run: (args: { data: unknown }) => unknown) =>
        ({ data }: { data: unknown }) =>
          run({ data: schema.parse(data) }),
    }),
  }),
}));
vi.mock("@tanstack/react-start/server", () => ({ getRequestHeader: () => "localhost" }));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  useNavigate: () => vi.fn(),
  useRouter: () => ({}),
}));
beforeEach(() => {
  vi.stubEnv("BUS_DATA_MODE", "fixture");
});
afterEach(() => {
  vi.unstubAllEnvs();
});

function render(result: Result, params: Params, children: ReactNode = <Content />) {
  return renderToStaticMarkup(
    <Context.Provider value={{ params, result, displayDialog: { current: null } }}>
      {children}
    </Context.Provider>,
  );
}

test.each([
  ["start", "Häufig gesucht"],
  ["karte", "Ort auf der Karte wählen"],
  ["orte", "Ort wählen"],
  ["hilfe", "Hilfe"],
  ["behoerden", "Behörden und Einrichtungen"],
  ["privat", "Für Bürgerinnen und Bürger"],
  ["unternehmen", "Für Unternehmen"],
  ["az", "Leistungen von A-Z"],
] as const)("Seiteninhalt und Metadaten für %s", async (page, heading) => {
  const params = { area: "10577", page };
  const result = await loadPortal(params);
  expect(result.type).toBe("page");
  expect(render(result, params)).toContain(heading);
  const head = seoHead(result, params);
  expect(head.meta).toContainEqual({ name: "robots", content: "noindex,follow" });
  expect(head.links[0]?.rel).toBe("canonical");
  expect(head.scripts[0]?.children).toContain("WebPage");
});
test("Detailseite verbindet Leistungsbeschreibung, Stelle und strukturierte Daten", async () => {
  const params = { area: "10577", service: "101688305", page: "az" } as const;
  const result = await loadPortal(params);
  expect(result.type).toBe("detail");
  const html = render(result, params);
  expect(html).toContain("Wohngeld");
  expect(html).toContain("Zuständige Stelle");
  expect(html).toContain("Zurück zu A–Z");
  const head = seoHead(result, params);
  expect(head.links[0]?.href).toContain("/leistungen/101688305-");
  expect(head.scripts[0]?.children).toContain("Wohngeld");
});
test("Suchtreffer und ungültige Orte erzeugen keine öffentlichen Detailverweise", async () => {
  const params = { page: "suche", ref: remember("Wohngeld") } as const;
  const result = await loadPortal(params);
  expect(result.type).toBe("results");
  expect(render(result, params)).toContain("Wohngeld");
  expect(seoHead(result, params).links).toEqual([]);
  const invalid = await loadPortal({ area: "0" });
  expect(statusOf(invalid)).toBe(404);
  expect(seoHead(invalid, { area: "0" }).scripts).toEqual([]);
  expect(render(invalid, {})).toContain("Ort auswählen");
});
test("Ein gesperrter Terminlink darf bei einer einzelnen Website den Warnhinweis nicht verdecken", async () => {
  const result = await loadPortal({});
  const url = "https://office.example/";
  const office = (linkBlocked: boolean) => ({
    id: "1",
    name: "Büro",
    linkBlocked,
    contacts: [{ type: "WWW", value: url, url }],
    appointment: "",
    appointmentRequired: false,
    addressArea: "",
    addresses: [],
    people: [],
    note: "",
    hours: "",
    point: undefined,
    mapId: "",
    mapTarget: "",
  });
  const renderOffice = (blocked: boolean) =>
    render(result, {}, <OfficeRows offices={[office(blocked)]} />);
  expect(renderOffice(false)).toContain("office-link");
  const html = renderOffice(true);
  expect(html).toContain("vorübergehend deaktiviert");
  expect(html).toContain(url);
  expect(html).not.toContain("office-link");
});

test("A–Z blättert nur im sichtbaren Orts- und Sprachkontext", async () => {
  const params = { page: "az", area: "10577", letter: "W" } as const;
  const result = await loadPortal(params);
  if (result.type !== "page") throw Error("Katalog fehlt");
  const rows = Array.from({ length: 21 }, (_, i) => ({ id: String(i), name: `W${i}` }));
  const dispose = trackLetter(params, {
    ...result,
    catalog: { ...result.catalog, letterRows: rows, total: 21 },
  });
  expect(dispose).toBeDefined();
  const next = { ...params, offset: "20" };
  try {
    expect(await loadPortal(next)).toMatchObject({ catalog: { items: [rows[20]], offset: 20 } });
    for (const change of [
      { area: "10688" },
      { lang: "en" },
      { service: "1" },
      { office: "1" },
      { ref: "x" },
      { page: "orte" },
    ] as const)
      expect(sameCatalogContext(params, { ...next, ...change })).toBe(false);
    expect(await loadPortal({ ...next, letter: "G" })).not.toMatchObject({
      catalog: { items: [rows[20]] },
    });
  } finally {
    dispose?.();
  }
  expect(await loadPortal(next)).not.toMatchObject({ catalog: { items: [rows[20]] } });
});
test("Allgemeine Hilfe ist an den Ort gebunden", async () => {
  const local = { area: "10678", service: "109331308" };
  const html = render(await loadPortal(local), local);
  expect(html).toContain("Beispielverwaltung Wustermark");
  expect(html).toContain("/beispiel.html?art=hilfe");
  const other = { area: "10640", service: "100036813" };
  expect(render(await loadPortal(other), other)).not.toContain("Allgemeine Hilfe");
});
