import { createBus } from "@sva/bus/server";
import { expect, test } from "vitest";
import { localized, onlineInfo, resolveTargets, visiblePeople } from "./service-context.server";

const source = {
  id: "3",
  name: "Antrag",
  url: "https://forms.example/start",
  configurationParameters: [{ value: "intern" }],
};
const target = { name: "Antrag", url: "https://forms.example/start?ort=1&x=a%20b#start" };
const allow = () => false;
test("Fertige Ziele und Notfallsperre vor Basisadresse", () => {
  expect(resolveTargets([source], [target], allow).chosen.map((x) => x.url)).toEqual([target.url]);
  for (const deny of [source.url, target.url])
    expect(resolveTargets([source], [target], (url) => url === deny)).toMatchObject({
      chosen: [],
      linkBlocked: true,
    });
  expect(resolveTargets([source], null, allow)).toMatchObject({ chosen: [], unresolved: true });
  expect(
    resolveTargets([source], [{ ...target, url: "https://forms.example/{id}" }], allow).unresolved,
  ).toBe(true);
});
test("Statische Ziele und eigenständige Verweise bleiben erhalten", () => {
  const a = { name: "Dienst", url: "https://a.example" };
  const b = { name: "Dienst", url: "https://b.example" };
  expect(resolveTargets([a, b], [a], allow).chosen).toEqual([a, b]);
  expect(resolveTargets([a], null, allow).chosen).toEqual([a]);
  expect(resolveTargets([], [target], allow).chosen).toEqual([target]);
});
test("Nur öffentliche Identifizierungsmittel und passender Dienst", () => {
  const data = {
    id: "3",
    name: "Antrag",
    trustLevel: "HOCH",
    supportedLanguages: ["de", "en"],
    identificationTypes: [
      { name: "Ausweis", notPublic: false },
      { name: "Intern", notPublic: true },
    ],
    onlinePaymentRequired: "TRUE",
  };
  expect(onlineInfo([data], ["3"])).toEqual({
    identification: "Ausweis",
    trust: "Hoch",
    payment: true,
    languages: "Deutsch, Englisch",
  });
  expect(onlineInfo([data], ["4"])).toBeNull();
});

test("Sichtbarkeit und beide Merkmale derselben Zuständigkeit sind erforderlich", async () => {
  const match = {
    publicServiceType: { id: "2" },
    areas: [{ id: "3" }],
    competenceCriterias: [],
    miscCriterias: [],
  };
  const row = {
    visible: true,
    anonymize: false,
    organisationalUnits: [{ id: "1" }],
    lastName: "Test",
    competences: [match],
  };
  const results = [
    {},
    { visible: false },
    { anonymize: true },
    { visible: undefined },
    { anonymize: undefined },
    { competences: [{ ...match, miscCriterias: ["Sonderfall"] }] },
    {
      competences: [
        { ...match, areas: [{ id: "8" }] },
        { ...match, publicServiceType: { id: "9" } },
      ],
    },
  ].map((x, i) => ({ object: { ...row, ...x, id: `Beispiel-${i}` } }));
  const bus = createBus({ mode: "live", key: "test" }, async () =>
    Response.json({ results, count: results.length, totalCount: results.length }),
  );
  expect((await visiblePeople(bus, "2", "3")).map((x) => x.id)).toEqual(["Beispiel-0"]);
});

test("Fehlende Übersetzung, zentrale Links und regionale Ergänzungen bleiben erhalten", () => {
  const data = {
    id: "1",
    name: "Beispiel",
    textBlocks: [
      {
        type: { key: "A", name: "Hinweis" },
        text: "Inhalt",
        externalLinks: [{ name: "Info", url: "https://example.org/" }],
        specialisations: [{ restrictedArea: "Stadt Muster", text: "Ort" }],
      },
    ],
  };
  const en = {
    id: "1",
    name: "Example",
    textBlocks: [{ type: { key: "A", name: "Note" }, text: "Body" }],
  };
  expect(localized(data, null, "2", true, false, ["Muster"]).language).toBe("de");
  const result = localized(data, en, "2", true, false, ["Muster"]);
  expect(result.sections.map((s) => [s.lang, s.body])).toEqual([
    ["en", "Body"],
    ["de", "Ort"],
  ]);
  expect(result.sections[0]?.references[0]?.url).toBe("https://example.org/");
});

test("Aufgelöste Ziele bleiben vor statischen Angeboten, Sperren und offene Parameter bleiben sichtbar", () => {
  const other = { url: "https://other.example/", name: "Weitere Hilfe" };
  const denied = { url: "https://blocked.example/", name: "Gesperrt" };
  const dynamic = { url: "https://forms.example/{id}", name: "Offen" };
  const result = resolveTargets(
    [other, denied, source, dynamic],
    [target],
    (url) => url === denied.url,
  );
  expect(result.chosen.map((item) => item.url)).toEqual([target.url, other.url]);
  expect(result.linkBlocked).toBe(true);
  expect(result.unresolved).toBe(true);
});

test("Übersetzter Teaser behält zusätzliche Verweise und nennt dasselbe Ziel nur einmal", () => {
  const block = (text: string, externalLinks: { name: string; url?: string }[]) => ({
    id: "1",
    name: "Test",
    textBlocks: [{ type: { key: "TEASER" }, text, externalLinks }],
  });
  const shared = { name: "Help", url: "https://example.org/help" };
  const extra = { name: "Info", url: "https://example.org/info" };
  const result = localized(
    block("Hinweis", [{ ...shared, name: "Hilfe" }, extra, { name: "Service" }]),
    block("Note", [shared, { name: "Service" }]),
    "2",
    true,
    false,
    [],
  );
  expect(result.intro).toBe("Note");
  expect(result.introReferences).toEqual([shared, { name: "Service", url: "" }, extra]);
  expect(result.sections).toHaveLength(0);
});
