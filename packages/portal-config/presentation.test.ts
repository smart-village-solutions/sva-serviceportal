import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import demo from "../../contracts/v1/examples/local.json" with { type: "json" };
import { images } from "./images.ts";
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

test("Aktionsfarbe ist optional und muss weiße Schrift tragen", () => {
  const withAction = (action: string) =>
    presentation({ ...demo, branding: { ...demo.branding, action } }, false);
  expect(local({})?.action).toBe(demo.branding.primary);
  expect(withAction("#C44D36")).toMatchObject({
    primary: demo.branding.primary,
    action: "#C44D36",
  });
  expect(() => withAction("#eeeeee")).toThrow(/Kontrast/);
  expect(() => withAction("red")).toThrow(/Farbwert/);
});

test("PNG benötigt genau einen Bildkopf und einen vollständigen Abschluss", () => {
  const png = readFileSync(new URL("../../apps/portal/sample/havel.png", import.meta.url));
  const load = (bytes: Buffer) =>
    images({ hero: "test.png" }, { "test.png": bytes.toString("base64") });
  expect(load(png).media.size).toBe(1);
  const duplicate = Buffer.concat([png.subarray(0, 33), png.subarray(8)]);
  for (const invalid of [
    png.subarray(0, 8),
    duplicate,
    png.subarray(0, -1),
    Buffer.concat([png, Buffer.of(0)]),
  ])
    expect(() => load(invalid)).toThrow(/PNG/);
});

test("Chat ist optional und akzeptiert keine beliebige Einbettungsadresse", () => {
  const neurabot = { name: "Assistenz", id: "11111111-2222-4333-8444-555555555555" };
  expect(local({})?.neurabot).toBeNull();
  expect(local({ neurabot })?.neurabot).toEqual(neurabot);
  expect(() => local({ neurabot: { ...neurabot, id: "https://example.org/" } })).toThrow();
});

test("Navigation behält die Reihenfolge und weist doppelte Leistungs-IDs trotz anderer Beschriftung ab", () => {
  const link = { serviceId: "42", label: demo.name };
  const portal = {
    ...demo,
    presentation: { features: { topics: false } },
    navigation: ["search", link, "topics", "offices", "help"],
  };
  expect(presentation(portal, false).navigation).toEqual(["search", link, "offices", "help"]);
  const duplicate = { ...link, label: { de: "Anderer Titel", en: "Other title" } };
  expect(() => presentation({ ...portal, navigation: [link, "help", duplicate] }, false)).toThrow(
    "Doppelte Leistungsreferenz",
  );
});
