import { expect, test } from "vitest";
import { applications, busLink } from "./service-targets.ts";

const offer = { id: "1", name: "Antrag", url: "https://example.org/antrag" };
test.each([
  "http://example.org/new",
  "https://example.net:8443/path",
  "https://example.org/?q=a+b&x=%2F#test",
  "https://example.org/#formular",
  "mailto:test@example.org",
  "tel:123",
])("BUS-Ziel unverändert übernehmen: %s", (url) => {
  const { actions } = applications(
    [{ ...offer, url, extra: true, configurationParameters: [{ id: 1 }] }],
    "2",
    false,
  );
  expect(actions[0]?.url).toBe(url);
});
test.each([
  undefined,
  null,
  [],
  "",
  "javascript:alert(1)",
  "data:text/html,test",
  "file:///tmp/test",
])("Kein aktiver Link für %j", (value) => {
  expect(busLink(value)).toBe("");
});
test("Identische Einträge behalten alle Quellen, verschiedene Bezeichnungen bleiben getrennt", () => {
  const { actions } = applications(
    [offer, { ...offer, id: "2" }, { ...offer, name: "Weiterer Zweck" }],
    "2",
    false,
  );
  expect(actions).toHaveLength(2);
  expect(actions[0]?.sourceIds).toEqual(["1", "2"]);
});

test("Die Feldreihenfolge innerhalb eines Parameters erzeugt kein zweites Angebot", () => {
  const params = [
    { name: "A", value: "1" },
    { name: "B", value: "2" },
  ];
  const rows = [
    { ...offer, configurationParameters: params },
    { ...offer, id: "2", configurationParameters: [{ value: "1", name: "A" }, params[1]] },
    { ...offer, id: "3", configurationParameters: params.toReversed() },
  ];
  expect(applications(rows, "2", false).actions.map((a) => a.sourceIds)).toEqual([
    ["1", "2"],
    ["3"],
  ]);
});
