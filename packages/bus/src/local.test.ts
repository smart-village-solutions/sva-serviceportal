import { expect, test } from "vitest";
import { formView, officeView, serviceView } from "./detail.ts";

test("Zentrale und örtliche Texte bleiben getrennt und in Gebietshierarchie", () => {
  const areas = ["Amt Nennhausen", "Gemeinde Nennhausen"];
  const data = {
    id: "1",
    name: "Test",
    textBlocks: [
      {
        type: { key: "A", name: "Kosten" },
        text: "Basis",
        specialisations: [...areas, "Stadt X"]
          .reverse()
          .map((restrictedArea) => ({ restrictedArea, text: "<p>Text</p><script>weg</script>" })),
      },
    ],
    periods: [{ name: "Frist", timeSpan: 1, periodUnit: "TAG" }],
    charges: [{ amount: 0, currency: "EUR" }],
  };
  const model = serviceView(data, "10659", true, true, areas);
  expect(model.sections.map((x) => x.title)).toEqual([
    "Kosten",
    "Kosten · Amt Nennhausen",
    "Kosten · Gemeinde Nennhausen",
    "Kosten",
    "Fristen",
  ]);
  expect(JSON.stringify(model)).not.toContain("weg");
  expect(model.sections.at(-2)?.body).toBe("0,00\u00a0€");
  expect(serviceView(data, "10654", true, true, [areas[0] ?? ""]).sections).toHaveLength(4);
});
test("Alle Formularziele bleiben unabhängig von Titel und ID erhalten", () => {
  const urls = ["https://forms.example/a?next=1&", "http://forms.example/b#blatt"];
  const form = { id: "4", name: "Beispiel", links: urls.map((url) => ({ url })) };
  expect(formView(form, false).urls).toEqual(urls);
  expect(formView(form, true).urls).toEqual(["/beispiel.html?art=4"]);
});
test("Termin und Webkontakt übernehmen BUS-Adressen", () => {
  const url = "https://example.org/termin?amt=1";
  const office = officeView({
    id: "1",
    name: "Liste",
    onlineAppointment: { link: url },
    communications: [{ type: { name: "WWW" }, value: url }],
  });
  expect(office.appointment).toBe(url);
  expect(office.contacts[0]?.url).toBe(url);
});
test("Textblock behält Links aus Feldern und HTML", () => {
  const url = "https://example.org/info?test=1";
  const model = serviceView(
    {
      id: "1",
      name: "Test",
      textBlocks: [
        {
          type: { name: "Infos" },
          externalLinks: [null, { name: "Liste", url }],
          text: '<a href="https://example.org/zwei">Mehr</a>',
        },
      ],
    },
    "1",
    true,
    false,
  );
  expect(model.sections[0]?.references).toEqual([
    { name: "Liste", url },
    { name: "Mehr", url: "https://example.org/zwei" },
  ]);
});

test("Kontaktprogramme erhalten nur eindeutige Ziele, der Anzeigetext bleibt gleich", () => {
  const values = [
    ["Telefon", "+49 (0) 30 123-45"],
    ["Telefon", "03385 123-4"],
    ["Mail", "kontakt+amt@example.org"],
    ["Fax", "030 12345"],
    ["Telefon", "123 oder 456"],
    ["WWW", "www.example.org/kontakt"],
    ["Mail", "info@example.org?bcc=test@example.org"],
  ];
  const office = officeView({
    id: "1",
    name: "Büro",
    communications: values.map(([name, value]) => ({ type: { name }, value })),
  });
  expect(office.contacts.map((c) => c.value)).toEqual(values.map((x) => x[1]));
  expect(office.contacts.map((c) => c.url)).toEqual([
    "tel:+493012345",
    "tel:033851234",
    "mailto:kontakt%2Bamt@example.org",
    "",
    "",
    "https://www.example.org/kontakt",
    "",
  ]);
});
test("Kartensuche verwendet nur die Besuchsadresse und keine Zusatzinformationen", () => {
  const a = {
    street: "Weg",
    houseNumber: "7",
    zipcode: "12345",
    area: { name: "Musterstadt" },
    comment: "Zimmer 9",
  };
  const office = officeView({
    id: "1",
    name: "Büro",
    addresses: [
      a,
      { ...a, type: { name: "Postanschrift" } },
      { ...a, mailbox: "34" },
      { ...a, street: "" },
    ],
  });
  expect(office.addressArea).toBe("Musterstadt");
  expect(office.addresses.map((a) => a.mapQuery)).toEqual(["Weg 7, 12345 Musterstadt", "", "", ""]);
});

test("Sprechzeiten in Tabellen behalten Zell- und Zeilengrenzen", () => {
  const openingHours =
    "<table><tr><th>Montag</th><td>9:00</td><td>12:00</td></tr><tr><th>Dienstag</th><td>geschlossen</td></tr></table>";
  const office = officeView({ id: "2", name: "Büro", openingHours });
  expect(office.hours).toMatch(/^Montag 9:00 12:00\n+Dienstag geschlossen$/);
});
test("Auch im Straßenfeld ist ein Postfach keine Besuchsanschrift", () => {
  const addresses = [{ street: "Postfach", houseNumber: "7", area: { name: "Stadt" } }];
  const office = officeView({ id: "2", name: "Amt", addresses });
  expect(office.addresses[0]?.location).toBe("Postfach 7\nStadt");
  expect(office.addresses[0]?.mapQuery).toBe("");
  expect(office.addressArea).toBe("");
});

test("Gebühren, Gültigkeitszeiträume und Fristen bleiben auch bei einseitigen Grenzen eindeutig", () => {
  const data = serviceView(
    {
      id: "1",
      name: "Auskunft",
      charges: [
        { lowerLimit: 5, currency: "EUR", validFrom: "2026-01-01", prepayment: true },
        {
          upperLimit: 25,
          currency: "EUR",
          validTo: "2026-12-31",
          chargeSpecificationUrl: "https://gebuehren.example/rechner",
        },
        {
          lowerLimit: 1,
          upperLimit: 3,
          currency: "EUR",
          validFrom: "2026-02-01",
          validTo: "2026-03-01",
        },
        { type: "KOSTENFREI", name: "Kostenfrei" },
      ],
      periods: [
        {
          timeSpan: 1,
          timeSpanTo: 2,
          periodUnit: "Tag",
          periodUnitTo: "Wochen",
          periodRepetition: "jährlich",
        },
      ],
      documents: [{}],
    },
    "1",
    true,
    false,
  );
  expect(data.sections.map((s) => s.body)).toEqual([
    "ab 5,00\u00a0€\nGültig ab 2026-01-01\nVorkasse möglich\nbis 25,00\u00a0€\nGültig bis 2026-12-31\n1,00\u00a0€ – 3,00\u00a0€\nGültig 2026-02-01 – 2026-03-01\nKostenfrei",
    "1 Tag – 2 Wochen\njährlich",
  ]);
  expect(data.sections[0]?.references).toContainEqual({
    name: "Gebühreninformation",
    url: "https://gebuehren.example/rechner",
  });
});
test("Unbekannte Anfahrt wird von explizit fehlendem Zugang unterschieden", () => {
  const model = officeView({
    id: "1",
    name: "Amt",
    addresses: [
      {},
      {
        wheelchairAccessible: false,
        elevator: false,
        parkingLots: [
          { name: "Hof", feeApply: false },
          { name: "Straße", feeApply: true },
          { name: "Platz" },
        ],
      },
      { elevator: true },
      { transportationStops: [{ name: "Markt", lines: [{ name: "7" }] }] },
      { descriptionLink: { link: "https://amt.example/weg" } },
    ],
    communications: [
      { type: { name: "Sonstiges" }, value: "privat" },
      { type: { name: "WWW" }, value: "ungültig" },
      { type: { name: "Fax" }, value: "123" },
    ],
    onlineAppointment: "https://amt.example/termin",
  });
  expect(model.addresses).toHaveLength(4);
  expect(model.addresses[0]?.access).toEqual(["Kein barrierefreier Zugang", "Kein Aufzug"]);
  expect(model.addresses[0]?.parking).toEqual([
    "Hof · gebührenfrei",
    "Straße · gebührenpflichtig",
    "Platz",
  ]);
  expect(model.addresses[1]?.access).toEqual(["Aufzug vorhanden"]);
  expect(model.addresses[2]?.stops).toEqual(["Markt · 7"]);
  expect(model.addresses[3]?.directionsUrl).toBe("https://amt.example/weg");
  expect(model.contacts.map((c) => c.url)).toEqual(["", ""]);
  expect(model.appointment).toBe("https://amt.example/termin");
  expect(formView({ id: "1", name: "Papierantrag" }, true).urls).toEqual([]);
});
test("Teaser ohne Doppelausgabe und bereinigte Verweise bei verwandten Leistungen", () => {
  const other = { id: "2", name: "Weiter" };
  const data = serviceView(
    {
      id: "1",
      name: "Test",
      textBlocks: [
        { type: { key: "TEASER", name: "Kurzinfo" }, text: "Erste Zeile<br>Zweite Zeile" },
        {
          type: { key: "HINWEIS", name: "Hinweis" },
          text: `<ul> <li><a href="https://amt.example/info"></a></li></ul>${"<div>".repeat(65)}zu tief${"</div>".repeat(65)}`,
        },
      ],
      relatedPublicServiceTypes: [other, null, other, { id: "1", name: "Test" }],
    },
    "1",
    true,
    false,
  );
  expect(data.related).toEqual([other]);
  expect(data.intro).toBe("Erste Zeile\nZweite Zeile");
  expect(data.sections).toHaveLength(1);
  expect(data.sections[0]?.body).not.toContain("zu tief");
  expect(data.sections[0]?.references[0]?.name).toBe("https://amt.example/info");
});

test("Der vollständige Teaser ersetzt den Auszug und behält Links und örtliche Ergänzungen", () => {
  const data = serviceView(
    {
      id: "1",
      name: "Test",
      teaser: "Auszug...",
      textBlocks: [
        { type: { key: "TEASER", name: "Teaser" }, text: " " },
        {
          type: { key: "TEASER", name: "Teaser" },
          text: 'Ein <a href="https://amt.example/info">Hinweis</a>',
          specialisations: [{ restrictedArea: "Ort", text: "Örtlicher Zusatz" }],
        },
        { type: { key: "KURZTEXT", name: "Kurztext" }, text: "Zusätzliche Angaben" },
      ],
    },
    "1",
    true,
    false,
    ["Ort"],
  );
  expect(data.intro).toBe("Ein Hinweis");
  expect(data.introReferences).toEqual([{ name: "Hinweis", url: "https://amt.example/info" }]);
  expect(data.sections.map((s) => s.body)).toEqual(["Örtlicher Zusatz", "Zusätzliche Angaben"]);
});
test("Bei leerem Teaser-Block bleibt der bereinigte Auszug erhalten", () => {
  const data = serviceView(
    {
      id: "1",
      name: "Test",
      teaser: "<p>Auszug</p>",
      textBlocks: [{ type: { key: "TEASER", name: "Teaser" }, text: "<p> </p>" }],
    },
    "1",
    false,
    false,
  );
  expect(data.intro).toBe("Auszug");
  expect(data.sections).toHaveLength(0);
});
