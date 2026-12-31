import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { OfficeRows } from "./detail";
import { orderedAreas } from "./place-selector";
import { Context } from "./portal-context";
import type { Params, Result } from "./portal-result";
import { loadPortal, remember, retryPart, sameCatalogContext, trackLetter } from "./research";
import { Route } from "./routes/index";
import { seoHead, statusOf } from "./seo";
import { recordVisit } from "./statistics";
import { MapCaption } from "./street-map";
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
const navigation = vi.hoisted(() => ({
  params: {} as Params,
  result: undefined as Result | undefined,
  target: undefined as Params | undefined,
}));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: unknown) => ({
    options,
    useSearch: () => navigation.params,
    useLoaderData: () => navigation.result,
  }),
  useRouterState: ({ select }: { select: (state: unknown) => unknown }) =>
    select({ isLoading: !!navigation.target, location: { search: navigation.target } }),
  Link: ({ children, title }: Readonly<{ children: ReactNode; title?: string }>) => (
    <span title={title}>{children}</span>
  ),
  useNavigate: () => vi.fn(),
  useRouter: () => ({ options: {} }),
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

function shell(result: Result, params: Params, target?: Params) {
  Object.assign(navigation, { result, params, target });
  const Component = Route.options.component;
  if (!Component) throw new Error("Route fehlt");
  return renderToStaticMarkup(<Component />);
}
test("Kopfzeile und Ladezustand folgen dem Ziel der Navigation", async () => {
  const params = { area: "10577" };
  const result = await loadPortal(params);
  const html = shell(result, params);
  expect(html).toContain("Hauptnavigation");
  expect(html).toContain("Rathenow");
  expect(html).toContain("<output>Verfügbare Gebiete</output>");
  expect(html).toContain("Dunklen Modus einschalten");
  expect(html).toContain("English");
  const target = { ...params, page: "az", letter: "W" } as const;
  expect(shell(result, params, target)).toContain("Leistungen mit W werden geladen");
  expect(shell(result, params, { ...target, area: "10688" })).toContain("Wird geladen…");
  const detail = await loadPortal({ ...params, service: "101688305" });
  expect(shell(detail, params, { ...params, service: "100036813" })).toContain(
    "Die Auskunft wird aktualisiert",
  );
  const english = { page: "suche", lang: "en" } as const;
  expect(shell(await loadPortal(english), english)).toContain("Main navigation");
});
test("Fehlende Leistung, Wartefrist und erneuter Versuch haben eigene Ausgaben", async () => {
  const params = { service: "101" };
  const missing = await loadPortal(params);
  expect(render(missing, params)).toContain("Leistung nicht gefunden");
  expect(render(missing, {})).toContain("Seite nicht gefunden");
  if (missing.type !== "failure") throw new Error("Fehleransicht fehlt");
  const retry = { ...missing, missing: false };
  expect(render(retry, params)).toContain("Versuchen Sie es später erneut");
  expect(render({ ...retry, wait: 5 }, params)).toContain("Bitte warten Sie");
});

test("Statistik zählt Wechsel und erste Suchseiten einmalig und respektiert Do Not Track", async () => {
  const request = vi.fn().mockResolvedValue(new Response());
  vi.stubGlobal("fetch", request);
  vi.stubGlobal("navigator", { doNotTrack: "0" });
  try {
    const start = await loadPortal({});
    const first = recordVisit(null, start, "de");
    expect(recordVisit(first, start, "de")).toBe(first);
    const local = await loadPortal({ area: "10577", service: "101688305" });
    const second = recordVisit(first, local, "en");
    const invalid = recordVisit(second, await loadPortal({ area: "0" }), "en");
    const search = await loadPortal({ page: "suche", ref: remember("zzzzzz"), area: "10577" });
    const third = recordVisit(invalid, search, "en");
    recordVisit(third, { ...search }, "en", "20");
    vi.stubGlobal("navigator", { doNotTrack: "1" });
    recordVisit(null, local, "de");
    expect(
      request.mock.calls.map(([url, options]) => [url, options.headers["X-Portal-Action"]]),
    ).toEqual(
      [
        "portal_open",
        "location_change",
        "language_change",
        "service_view",
        "location_change",
        "search",
        "search_empty",
      ].map((name) => ["/_usage", name]),
    );
  } finally {
    vi.unstubAllGlobals();
  }
});

test("Kartenhinweise unterscheiden genaue und ungefähre Standorte sowie Ausfälle", async () => {
  const result = await loadPortal({});
  const caption = (status: "loading" | "street" | "exact" | "failed") =>
    render(result, {}, <MapCaption status={status} />);
  expect(caption("street")).toContain("Ungefähre Lage");
  expect(caption("exact")).not.toContain("Ungefähre Lage");
  expect(caption("exact")).toContain("OpenStreetMap");
  expect(caption("failed")).toContain("Karte nicht verfügbar");
  expect(caption("loading")).toContain("Karte wird geladen");
});
test("Startseite, verschachteltes Thema und Katalogseiten enthalten die passenden Verweise", async () => {
  const start = await loadPortal({});
  expect(seoHead(start, {}).links[0]?.href).toContain("/de/");
  const topic = { page: "privat", topic: "109394482", area: "10577" } as const;
  const html = render(await loadPortal(topic), topic);
  expect(html).toContain("Bauen und Wohnen");
  expect(html).toContain("Wohnen und Umzug");
  const params = { page: "az" } as const;
  const result = await loadPortal(params);
  if (result.type !== "page") throw new Error("Katalog fehlt");
  const catalog = { ...result.catalog, total: 65, offset: 40 };
  const page = render({ ...result, catalog }, params);
  expect(page).toContain("Seite 3 / 4");
  expect(page).toContain("Zurück");
  expect(page).toContain("Weiter");
});

test("Detail und Ortsteil behalten den Ortsbezug und die Sprachinformation", async () => {
  const params = { area: "10578", service: "101688305", lang: "en" } as const;
  const result = await loadPortal(params);
  expect(result.type).toBe("detail");
  expect(result.area).toBe(params.area);
  expect(render(result, params)).toContain("Responsible office");
  const required = { ...result, type: "required" } as const;
  expect(shell(required, {}, { page: "az" })).toContain("Für welchen Ort suchen Sie?");
});

test("Themen und Direktzugänge berücksichtigen Gebiet und lokale Zuständigkeit", async () => {
  const { loadTopics, loadAccess } = await import("./research");
  const area = "10577";
  const topics = await loadTopics({ data: { area } });
  expect(topics?.privat.map((item) => item.name)).toContain("Bauen und Wohnen");
  expect(await loadTopics({ data: { area: "999999999" } })).toBeNull();
  const data = { area, service: "101688305", topic: true };
  expect((await loadAccess({ data }))?.intro).toContain("Zuschuss zu den Wohnkosten");
  expect(await loadAccess({ data: { ...data, topic: false } })).toBeNull();
  expect(await loadAccess({ data: { ...data, area: "999999999" } })).toBeNull();
});

test("Personalisierte Seiten erhalten keine öffentlichen Metadaten", async () => {
  const data = await loadPortal({});
  const result = {
    ...data,
    indexable: true,
    view: { ...data.view, profileName: "Mein Testportal" },
  };
  for (const lang of [undefined, "en"] as const) {
    const head = seoHead(result, { page: "konto", lang });
    expect(head.meta[0]).toMatchObject({
      title: expect.stringContaining(lang ? "My portal" : "Mein Testportal"),
    });
    expect(head.meta).toContainEqual({ name: "robots", content: "noindex,follow" });
    expect(head.links).toEqual([]);
    expect(head.scripts).toEqual([]);
  }
});
test.each(["hilfe", "orte", "karte", "start"] as const)(
  "Englische Metadaten für %s bleiben ohne Ortsparameter indexierbar",
  async (page) => {
    const params = { page, lang: "en" } as const;
    const result = await loadPortal(params);
    const head = seoHead({ ...result, indexable: true }, params);
    expect(head.meta).toContainEqual({ name: "robots", content: "index,follow" });
    expect(head.meta).toContainEqual({ property: "og:locale", content: "en_GB" });
    expect(head.links[0]?.href).toContain("/en/");
  },
);
test("Katalog verweist auf die tatsächliche Seite und schließt leere Listen aus", async () => {
  const params = { page: "az", letter: "W", area: "10577" } as const;
  const result = await loadPortal(params);
  if (result.type !== "page") throw Error("Katalog fehlt");
  const catalog = { ...result.catalog, offset: 20, total: 21 };
  const page = seoHead({ ...result, catalog }, params);
  expect(page.links[0]?.href).toContain("/leistungen/w/seite/2/");
  expect(page.meta[0]).toMatchObject({ title: expect.stringContaining("Seite 2") });
  expect(seoHead({ ...result, catalog: { ...catalog, items: [] } }, params).links).toEqual([]);
});

test.each([
  ["impressum", "Impressum"],
  ["datenschutz", "Datenschutz"],
  ["barrierefreiheit", "Barrierefreiheit"],
] as const)("Fehlende Inhalte für %s bleiben als solche erkennbar", async (page, title) => {
  const result = await loadPortal({ page: "start" });
  const html = render(result, { page });
  expect(html).toContain(`<h1>${title}</h1>`);
  expect(html).toContain("derzeit nicht verfügbar");
});
test("Standardgebiet vor alphabetisch sortierten Orten anzeigen", async () => {
  const { view } = await loadPortal({ page: "start" });
  const areas = { "1": "West", "2": "Kreis", "3": "Ost", "4": "Nord" };
  expect(orderedAreas({ ...view, defaultAreaId: "2", areas }).map(([id]) => id)).toEqual([
    "2",
    "4",
    "3",
    "1",
  ]);
});

test("Leere Suche und bereits angezeigte Treffer haben unterschiedliche Hinweise", async () => {
  const params = { page: "suche", ref: remember("Wohngeld") } as const;
  const result = await loadPortal(params);
  if (result.type !== "results") throw new Error("Suchergebnis erwartet");
  const list = { ...result.list, items: [] };
  const seen = render({ ...result, list: { ...list, received: 1 } }, params);
  expect(seen).toContain("bereits angezeigt");
  expect(seen).not.toContain("Ändern Sie den Suchbegriff");
  const empty = render({ ...result, list: { ...list, received: 0, total: 0 } }, params);
  expect(empty).toContain("0 Treffer");
  expect(empty).toContain("Ändern Sie den Suchbegriff");
  expect(empty).not.toContain("bereits angezeigt");
});

test("Erneuter Abruf liefert nur die angeforderte Teilantwort für den gewählten Ort", async () => {
  const data = { area: "10577", service: "100036813" };
  const forms = await retryPart({ data: { ...data, part: "forms" } });
  expect(forms).not.toHaveProperty("office");
  expect(forms).toMatchObject({
    forms: { failure: false, forms: [{ id: "108551111" }, { id: "108551107" }] },
  });
  const office = await retryPart({ data: { ...data, part: "office" } });
  expect(office).not.toHaveProperty("forms");
  expect(office).toMatchObject({
    office: { failure: "", offices: [{ name: "Stadt Rathenow · Ordnung und Gewerbe" }] },
  });
});
test.each(["10547", "999999999"])(
  "Kein örtlicher Teilabruf für Kreis oder unbekanntes Gebiet %s",
  async (area) => {
    for (const part of ["office", "forms"] as const) {
      await expect(retryPart({ data: { area, service: "100036813", part } })).rejects.toThrow(
        "Ungültiges Gebiet",
      );
    }
  },
);

test("Kosten behalten Tabelle, Hinweise und freigegebene Links an ihrer Position", async () => {
  const params = { area: "10577", service: "101688305" };
  const result = await loadPortal(params);
  if (result.type !== "detail") throw new Error("Detailseite erwartet");
  const base = { lang: "de" as const, localArea: "", body: "Kosten", title: "Kosten" };
  const html = render(
    {
      ...result,
      sections: [
        {
          ...base,
          key: "GEBUEHREN",
          entries: [],
          references: [],
          parts: [
            {
              kind: "table",
              id: 0,
              children: [
                {
                  kind: "tbody",
                  id: 0,
                  children: [
                    {
                      kind: "tr",
                      id: 0,
                      children: [
                        { kind: "th", id: 0, children: [{ kind: "text", value: "Tarif", id: 0 }] },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          ...base,
          key: "Kosten",
          parts: [],
          references: [
            { name: "Preisliste", url: "https://amt.example/preise" },
            { name: "Gesperrt", url: "" },
          ],
          entries: [
            { id: 0, name: "Grundgebühr", value: "12 €", notes: ["Erstausstellung"], links: [0] },
            { id: 1, name: "Zuschlag", value: "5 €", notes: [], links: [1] },
          ],
        },
      ],
    },
    params,
  );
  expect(html).toContain("<table>");
  expect(html).toContain("Tarif");
  expect(html.match(/Kosten<\/h2>/g)).toHaveLength(1);
  const items = html.split('class="service-entry"');
  expect(items).toHaveLength(3);
  expect(items[1]).toContain("Erstausstellung");
  expect(items[1]).toContain('href="https://amt.example/preise"');
  expect(items[2]).toContain("Zuschlag");
  expect(items[2]).not.toContain("Preisliste");
  expect(html).not.toContain("Gesperrt");
});
