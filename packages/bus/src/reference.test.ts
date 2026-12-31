import { expect, test } from "vitest";
import { startBus, testKey } from "../../../tests/bus-http.ts";
import { createBus } from "./client.server.ts";
import { compareCase, inspectCase, message } from "./reference.ts";

const identity = { area: "10577", service: "101688305" };
function client(origin: string) {
  return createBus({ mode: "live", key: testKey }, (url, init) =>
    fetch(origin + url.pathname + url.search, init),
  );
}
test("Fachliche Änderungen und technische Störungen lassen die Referenz unverändert", async () => {
  const normal = await startBus();
  try {
    const expected = await inspectCase(client(normal.origin), identity);
    const original = structuredClone(expected);
    Object.freeze(expected.offices);
    Object.freeze(expected);
    for (const [scenario, part] of [
      ["changed", "Zuständigkeit"],
      ["links", "Verweise"],
      ["offline", "upstream"],
      ["limited", "rate-limit"],
      ["invalid", "invalid-response"],
    ] as const) {
      const simulated = await startBus(scenario);
      try {
        const result = await compareCase(client(simulated.origin), expected);
        expect(message(result)).toContain(part);
        expect(result.status).toBe(
          ["changed", "links"].includes(scenario) ? "changed" : "unavailable",
        );
        expect(message(result)).not.toMatch(/https?:|synthetic-http-test|Andere Stelle/);
        expect(expected).toEqual(original);
      } finally {
        simulated.close();
      }
    }
    expect(await compareCase(client(normal.origin), expected)).toEqual({ status: "ok" });
  } finally {
    normal.close();
  }
});
