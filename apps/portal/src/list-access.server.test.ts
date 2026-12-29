import { createBus } from "@sva/bus/server";
import { expect, test } from "vitest";
import { listAccess } from "./list-access.server";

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
