import { expect, test } from "vitest";
import demo from "../../contracts/v1/examples/local.json" with { type: "json" };
import { presentation } from "./presentation.ts";
import { createRegistry } from "./server.ts";

function local(config: unknown) {
  return createRegistry([{ ...demo, presentation: config }])("demo.example")?.view.presentation;
}

test("Lokale Texte, Navigation und Funktionen sind je Portal getrennt", () => {
  const headline = { de: "Vorgänge", en: "Services" };
  const faq = [
    { id: "zeiten", question: { de: "Wann?", en: "When?" }, answer: { de: "Heute", en: "Today" } },
  ];
  const view = local({
    headline,
    faq,
    languages: ["de"],
    features: { location: false, topics: false, popular: false },
    topicRoots: { privat: "11", unternehmen: "22" },
  });
  expect(view?.navigation).toEqual(["search", "az", "offices", "help"]);
  expect(view).toMatchObject({
    headline,
    faq,
    languages: ["de"],
    hero: "",
    crest: "",
    logo: "",
    region: null,
    features: { map: false, location: false },
    topicRoots: { privat: "11", unternehmen: "22" },
  });
  expect(local({})?.languages).toEqual(["de", "en"]);
  expect(local({})?.faq).toEqual([]);
});

test("Doppelte Fragen, unzulässige Medien, unbekannte Sprachen und eigene CSS-Eingaben scheitern", () => {
  const question = { id: "test", question: demo.name, answer: demo.help };
  for (const value of [
    { faq: [question, question] },
    { hero: "../bild.png" },
    { logo: "https://example.com/image.png" },
    { languages: ["en"] },
    { css: "body {}" },
    { topicRoots: { privat: "1", unternehmen: "1" } },
    { headline: { de: "Ohne Übersetzung" } },
  ])
    expect(() => local(value)).toThrow();
});

test("Kontraste, lokale Schriftarten und Ortspflicht vor Aktivierung prüfen", () => {
  for (const bad of [{ primary: "#cccccc" }, { secondary: "#ffffff" }, { font: "remote" }])
    expect(() =>
      presentation({ ...demo, branding: { ...demo.branding, ...bad } }, false),
    ).toThrow();
  expect(() =>
    presentation(
      { ...demo, locationPolicy: "before-search", presentation: { features: { location: false } } },
      false,
    ),
  ).toThrow();
});
