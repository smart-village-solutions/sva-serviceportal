import { expect, test } from "vitest";
import { createBus } from "./client.server.ts";
import { serviceView } from "./detail.ts";

test("Ausführbares HTML bleibt entfernt, fremde Webziele werden übernommen", () => {
  const projected = serviceView(
    {
      id: "101688305",
      name: "Beispiel",
      textBlocks: [
        {
          type: { key: "A", name: "Inhalt" },
          text: "<p>Text &amp; mehr</p><script>hidden</script><img src=x onerror=hidden><ul><li>Eintrag</li></ul>",
          externalLinks: [{ name: "Textlink", url: "javascript:alert(1)" }],
        },
      ],
      onlineServices: [
        {
          name: "Antrag",
          url: "https://serviceportal.gemeinsamonline.de.invalid/Onlinedienste/Service/Entry/WOGEMIZUEA",
          configurationParameters: [],
        },
      ],
    },
    "10577",
    true,
    false,
  );
  expect(projected.sections[0]?.body).toContain("Text & mehr");
  expect(projected.sections[0]?.body).toContain("• Eintrag");
  expect(JSON.stringify(projected)).not.toMatch(/hidden|javascript|onerror/);
  expect(projected.actions[0]?.url).toContain("gemeinsamonline.de.invalid");
});
test("Nur deckungsgleiche Ziele zusammenführen und keine unbekannten Parameter senden", async () => {
  const detail = await createBus({ mode: "fixture" }).service("101688305", "10688");
  const offers = detail.onlineServices ?? [];
  const projected = serviceView(
    {
      ...detail,
      onlineServices: [
        ...offers,
        { ...offers[0], configurationParameters: [{ value: "private" }] },
        { ...offers[0], url: `${String(offers[0]?.url)}?a=123` },
      ],
    },
    "10688",
    true,
    false,
  );
  expect(projected.actions.map((a) => a.sourceIds.length)).toEqual([2, 1, 1, 1]);
  expect(JSON.stringify(projected.actions)).not.toContain("private");
  expect(serviceView(detail, "10547", false, false).actions).toEqual([]);
});

test("Kreisansicht unterdrückt die Zuständigkeit auch bei örtlichen Ergänzungen", () => {
  const block = {
    type: { key: "ZUSTSTELLE", name: "Zuständige Stelle" },
    text: "Stelle",
    specialisations: [{ restrictedArea: "Landkreis Test", text: "Kreisamt" }],
  };
  const service = { id: "1", name: "Beispiel", textBlocks: [block] };
  const hierarchy = ["Landkreis Test"];
  expect(serviceView(service, "1", false, false, hierarchy).sections).toEqual([]);
  expect(serviceView(service, "2", true, false, hierarchy).sections.map((s) => s.body)).toEqual([
    "Stelle",
    "Kreisamt",
  ]);
});

test("Defekte Nachbareinträge verschlucken keine gültigen örtlichen Texte", () => {
  const textBlocks = [
    {
      type: { key: "A", name: "Kosten" },
      specialisations: [null, { restrictedArea: "Stadt Muster", text: "Gebührenfrei" }],
    },
  ];
  const model = serviceView({ id: "1", name: "Test", textBlocks }, "2", true, false, [
    "Stadt Muster",
  ]);
  expect(model.sections[0]?.body).toBe("Gebührenfrei");
});

test("Strukturierte Unterlagen erhalten eingebettete Verweise", () => {
  const documents = [
    {
      note: '<a href="https://forms.example/b">Blatt</a>',
      description: '<a href="javascript:alert(1)">Hinweis</a>',
    },
  ];
  const model = serviceView({ id: "1", name: "Test", documents }, "2", true, false);
  expect(model.sections[0]?.references).toEqual([
    { name: "Blatt", url: "https://forms.example/b" },
  ]);
  expect(model.sections[0]?.body).toBe("Blatt\nHinweis");
});

test("Strukturierte Zeiträume und Gebühren respektieren die Gebietshierarchie", () => {
  const record = {
    id: "1",
    name: "Prüfung",
    charges: [
      {
        restrictedArea: "Stadt Muster",
        lowerLimit: 5,
        upperLimit: 25,
        currency: "EUR",
        chargeSpecificationUrl: "https://example.org/kosten",
      },
      { restrictedArea: "Gemeinde Fremd", amount: 123 },
      { amount: 0, currency: "EUR" },
    ],
    periods: [{ dateFrom: "2027-01-01T00:00:00", dateTo: "2027-02-01" }],
    servicePeriods: [{ timeSpan: 1, timeSpanTo: 4, periodUnit: "TAG" }],
  };
  const sections = serviceView(record, "2", true, false, ["Muster"]).sections;
  expect(sections.map((s) => s.body)).toEqual([
    "0,00\u00a0€",
    "5,00\u00a0€ – 25,00\u00a0€",
    "2027-01-01 – 2027-02-01",
    "1 Tag – 4 Tage",
  ]);
  expect(sections[1]?.references[0]?.url).toBe("https://example.org/kosten");
  expect(serviceView(record, "3", false, false).sections).toHaveLength(3);
});

test("Kostenfreiheit ist ohne Betrag oder Hinweis sichtbar", () => {
  expect(
    serviceView({ id: "1", name: "Beispiel", charges: [{ type: "KOSTENFREI" }] }, "1", true, false)
      .sections[0]?.body,
  ).toBe("Kostenfrei");
});

test("Gleiche Linkziele gehören zu den jeweiligen Datensätzen, Einträge ohne Ziel bleiben ohne Link", () => {
  const url = "https://amt.example/preise";
  const charges = [
    { name: "Gebühr", amount: 12.5, currency: "EUR", chargeSpecificationUrl: url },
    { name: "Ausnahme", type: "KOSTENFREI", chargeSpecificationUrl: "javascript:alert(1)" },
    { name: "Zuschlag", note: `<a href="${url}">Quelle</a>` },
  ];
  const section = serviceView({ id: "1", name: "Test", charges }, "1", true, false).sections[0];
  expect(section?.entries.map((x) => x.links)).toEqual([[0], [], [1]]);
  expect(section?.references.map((x) => x.url)).toEqual([url, url]);
  expect(section?.entries[0]?.value).toBe("12,50\u00a0€");
  expect(section?.entries[1]?.value).toBe("Kostenfrei");
});

test("Absätze, Zeilenwechsel, Tabellen und Listen behalten ihre Grenzen", () => {
  const text =
    "<p>A<br>B</p><p>C</p><ul><li>D</li><li>E</li></ul><table><tr><td>F</td><td>G</td></tr><tr><td>H</td><td>I</td></tr></table>";
  const section = serviceView(
    { id: "1", name: "Test", textBlocks: [{ type: { name: "Info" }, text }] },
    "1",
    true,
    false,
  ).sections[0];
  expect(section?.parts.map((p) => p.kind)).toEqual(["p", "p", "ul", "table"]);
  expect(section?.body).toContain("A\nB\n\nC");
  expect(section?.body).toContain("• D\n• E");
  expect(section?.body).toContain("F G\nH I");
});
