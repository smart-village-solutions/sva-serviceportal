import { createBus } from "@sva/bus/server";
import { expect, test } from "vitest";
import { listAccess, topicAccess } from "./list-access.server";

const bus = createBus({ mode: "fixture" });
const apply = { name: "Antrag", url: "https://forms.example/apply" };

test("Ein Webziel belegt keine vollständige Online-Erledigung", async () => {
  const access = await listAccess(
    { ...bus, applicationLinks: async () => [apply] },
    "10577",
    "109331308",
    "example",
    false,
  );
  expect(access).toEqual({ url: apply.url, fullyOnline: false });
});
test("Kein Direktziel bei mehreren Zwecken oder fehlender Zuordnung", async () => {
  expect(await listAccess(bus, "10577", "101688305", "example", false)).toBeNull();
  expect(await listAccess(bus, "10577", "100036813", "example", false)).toBeNull();
});
test("Unvollständige, gesperrte und nicht webbasierte Ziele nicht als Antrag anbieten", async () => {
  for (const url of ["https://forms.example/{id}", "mailto:a@example.org", "javascript:void(0)"]) {
    const service = async () => ({
      id: "42",
      name: "Beispiel",
      onlineServices: [apply, { name: "Alternative", url }],
    });
    expect(await listAccess({ ...bus, service }, "10577", "42", "example", false)).toBeNull();
  }
});

test("Kreisweite Vorschau zeigt nur Kurztext, örtlicher Teilausfall lässt den Text stehen", async () => {
  const failure = async () => {
    throw Error("offline");
  };
  const partial = { ...bus, offices: failure, applicationLinks: failure };
  const district = await topicAccess(bus, "10547", "101688305", "example", true, false);
  expect(district.intro).toContain("Zuschuss zu den Wohnkosten");
  expect(district.office).toBe("");
  expect(district.url).toBe("");
  const local = await topicAccess(partial, "10577", "101688305", "example", true, true);
  expect(local).toMatchObject({ intro: district.intro, office: "", url: "", fullyOnline: false });
});
test("Mehrere Stellen führen nicht zur Auswahl der ersten Stelle", async () => {
  const offices = async () => ({
    total: 2,
    items: [
      { id: "1", name: "Büro A" },
      { id: "2", name: "Büro B" },
    ],
  });
  const result = await topicAccess(
    { ...bus, offices },
    "10577",
    "101688305",
    "example",
    true,
    true,
  );
  expect(result).toMatchObject({ office: "", multipleOffices: true, url: "" });
});

test.each([
  ["a".repeat(210), "a".repeat(210)],
  ["a".repeat(211), `${"a".repeat(207)}…`],
  [`Kurzer   Text\n${"b".repeat(210)}`, "Kurzer Text…"],
])("Themenvorschau kürzt lange Texte an der Wortgrenze (Fall %#)", async (teaser, expected) => {
  const service = async () => ({ id: "42", name: "Beispiel", teaser });
  const result = await topicAccess({ ...bus, service }, "10547", "42", "example", true, false);
  expect(result.intro).toBe(expected);
});
