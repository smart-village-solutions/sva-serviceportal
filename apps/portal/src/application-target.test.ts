import { expect, test } from "vitest";
import { applicationTarget } from "./application-target";

test("Antragsziel zeigt ausschließlich den Host oder die lokale Vorschau", () => {
  const url = "https://service.example.org:8443/path?ref=123#form";
  expect(applicationTarget(url, false)).toBe("Externer Dienst · service.example.org");
  expect(applicationTarget(url, true)).toBe("External service · service.example.org");
  expect(applicationTarget("/beispiel.html?art=test", false)).toBe(
    "Beispiel für einen Onlinedienst",
  );
  expect(applicationTarget("/beispiel.html", true)).toBe("Example online service");
});
