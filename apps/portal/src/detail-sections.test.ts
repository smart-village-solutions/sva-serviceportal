import { expect, test } from "vitest";
import { organizeSections, type ServiceSection } from "./detail-sections";

function section(key: string, localArea = ""): ServiceSection {
  return {
    key,
    localArea,
    lang: "de",
    title: key,
    body: "Text",
    references: [],
    parts: [],
    entries: [],
  };
}

test("Fachabschnitte behalten ihre Anker und unbekannte Typen ihre Reihenfolge", () => {
  const keys = [
    "RECHTSBEHELF",
    "WEITEREINFO",
    "URHEBER",
    "FRISTEN",
    "X",
    "BEARBEITUNGSDAUER",
    "KOSTEN",
    "Y",
    "VERFAHRENSABLAUF",
    "RECHTSGRUNDLAGE",
    "WASMITBRINGEN",
    "FREIGABE",
    "VORAUSSETZUNG",
    "LLGBESCHREIBUNG",
  ];
  const { metadata, sections } = organizeSections(keys.map((key) => section(key)));
  expect(metadata.map((s) => s.key)).toEqual(["URHEBER", "FREIGABE"]);
  expect(sections.map((s) => s.key)).toEqual([
    "LLGBESCHREIBUNG",
    "VORAUSSETZUNG",
    "WASMITBRINGEN",
    "KOSTEN",
    "FRISTEN",
    "BEARBEITUNGSDAUER",
    "VERFAHRENSABLAUF",
    "WEITEREINFO",
    "X",
    "Y",
    "RECHTSGRUNDLAGE",
    "RECHTSBEHELF",
  ]);
  expect(sections.at(-1)?.anchor).toBe("abschnitt-1");
  expect(sections[0]?.anchor).toBe("abschnitt-12");
});

test("Gebühren bleiben mit Hinweisen und Verweisen im passenden Gebiet und in ihrer Sprache", () => {
  const costs = section("Kosten-Ort", "Ort");
  costs.references = [{ name: "Quelle", url: "https://example.org" }];
  costs.entries = [0, 1].map((id) => ({
    id,
    name: "Gebühr",
    value: "10 €",
    notes: ["Hinweis"],
    links: [0],
  }));
  const en = section("GEBUEHREN-Ort", "Ort");
  en.lang = "en";
  const { sections } = organizeSections([
    section("GEBUEHREN"),
    en,
    section("GEBUEHREN-Ort", "Ort"),
    section("VORAUSSETZUNG"),
    costs,
  ]);
  expect(sections).toHaveLength(3);
  expect(sections[1]?.fees?.map((s) => s.supplement)).toEqual([undefined, costs]);
  expect(sections[1]?.fees?.[1]?.anchor).toBe("abschnitt-3");
  expect(sections.at(-1)?.title).toBe("Fees");
});
