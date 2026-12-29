import { createRegistry } from "@sva/portal-config/server";
import { expect, test, vi } from "vitest";
import demo from "../../../contracts/v1/examples/local.json" with { type: "json" };
import { portalContext } from "./registry.server";

test("Zehn Katalogansichten brauchen einen HTTP-Aufruf, freie Suchanfragen bleiben unabhängig", async ({
  onTestFinished,
}) => {
  onTestFinished(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });
  const transport = vi.fn(async () =>
    Response.json({ totalCount: 0, count: 0, results: [], values: [] }),
  );
  vi.stubGlobal("fetch", transport);
  vi.stubEnv("BUS_DATA_MODE", "live");
  vi.stubEnv("PORTAL_BUS_KEY_DEMO", "synthetic");
  const config = { ...demo, busCache: { enabled: true } };
  function createConnection(version: number) {
    const resolve = createRegistry([{ ...config, version }]);
    return (mode?: "area-search") => {
      const portal = resolve("demo.example");
      if (!portal) throw Error("Portal fehlt");
      return portalContext(portal, "demo.example").connect(mode);
    };
  }
  const connect = createConnection(2);
  for (let i = 0; i < 10; i++) await connect().catalog("901");
  expect(transport).toHaveBeenCalledTimes(1);
  const next = createConnection(3);
  await next().catalog("901");
  expect(transport).toHaveBeenCalledTimes(2);
  for (let i = 0; i < 2; i++) {
    await connect().search("Test", "901");
    await connect("area-search").areas("Ort");
  }
  expect(transport).toHaveBeenCalledTimes(6);
});
