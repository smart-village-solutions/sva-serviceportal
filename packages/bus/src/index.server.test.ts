import { describe, expect, it, vi } from "vitest";
import { BusError, configuredBus, createBus } from "./index.server.ts";

const params = { mode: "live", key: "test-secret" } as const;
const empty = { results: [], count: 0, totalCount: 0 };
const json = (v: unknown) => async () => Response.json(v);
describe("BUS server boundary", () => {
  it("uses the SVA origin, language, state, constrained path and query", async () => {
    const fetcher = vi.fn(async (_url: URL, _options: RequestInit) => Response.json(empty));
    const bus = createBus(params, fetcher);
    await bus.forms("12", "34");
    expect(fetcher).toHaveBeenCalledWith(
      new URL(
        "https://bus-api.smart-village.app/api/v1/form/find?pstId=12&areaId=34&includeLocalForms=true&offset=0&limit=50",
      ),
      expect.objectContaining({
        redirect: "error",
        method: "GET",
        headers: expect.objectContaining({
          "x-api-key": "test-secret",
          "x-federal-state": "BB",
          "Accept-Language": "de",
        }),
      }),
    );
    await bus.search("abc&areaId=999", "34", 0, 20, "en");
    expect(fetcher.mock.calls[1]?.[1]).toMatchObject({
      method: "GET",
      headers: { "Accept-Language": "en" },
    });
    expect(fetcher.mock.calls[1]?.[0].searchParams.get("searchWord")).toBe("abc&areaId=999");
    expect(fetcher.mock.calls[1]?.[0].searchParams.getAll("areaId")).toEqual(["34"]);
  });
  it("selects the state per live client and rejects unknown values", async () => {
    const env = { BUS_DATA_MODE: "live", BUS_BB_CONNECTOR_API_KEY: "test-secret" };
    const fetcher = vi.spyOn(globalThis, "fetch").mockImplementation(json(empty));
    try {
      const st = configuredBus({ ...env, BUS_FEDERAL_STATE: "ST" });
      await st.officeDirectory("901");
      await configuredBus(env).officeDirectory("901");
      expect(
        fetcher.mock.calls.map(([, init]) => new Headers(init?.headers).get("x-federal-state")),
      ).toEqual(["ST", "BB"]);
      expect(() => configuredBus({ ...env, BUS_FEDERAL_STATE: "XX" })).toThrow("config");
    } finally {
      fetcher.mockRestore();
    }
  });
  it("does not accept an invalid mode or a missing key", () => {
    expect(() => configuredBus({ BUS_DATA_MODE: "other" })).toThrow(BusError);
    expect(() => configuredBus({ BUS_DATA_MODE: "live" })).toThrow("config");
  });
  it("does not forward path fragments", async () => {
    const fetcher = vi.fn(json(empty));
    await expect(createBus(params, fetcher).service("../x", "1")).rejects.toThrow("invalid-input");
    expect(fetcher).not.toHaveBeenCalled();
  });
});
describe("BUS fixture and response fields", () => {
  it("uses synthetic data without transport and keeps area boundaries", async () => {
    const fetcher = vi.fn(json(empty));
    const bus = createBus({ mode: "fixture" }, fetcher);
    expect((await bus.areas("Rathenow")).items[0]?.id).toBe("10577");
    const id = (await bus.search("Wohngeld", "10547")).items[0]?.id ?? "";
    expect((await bus.offices(id, "10577")).items[0]?.name).toContain("Landkreis");
    expect((await bus.offices(id, "10688")).items[0]?.name).toContain("144 Wohnen");
    expect((await bus.offices(id, "10547")).items).toEqual([]);
    expect((await bus.catalog("10547", 1, 1)).items).toHaveLength(1);
    expect((await bus.service(id, "10577")).id).toBe(id);
    expect(fetcher).not.toHaveBeenCalled();
  });
  it("accepts opening hours as text", async () => {
    const bus = createBus(
      params,
      json({
        count: 1,
        totalCount: 1,
        results: [{ object: { id: "99", name: "Stadt", openingHours: "Montag" } }],
      }),
    );
    expect((await bus.offices("1", "2")).items[0]?.openingHours).toBe("Montag");
  });
  it.each([
    [401, "access"],
    [403, "access"],
    [429, "rate-limit"],
    [500, "upstream"],
    [503, "upstream"],
    [404, "http"],
  ] as const)("classifies HTTP %s", async (status, kind) => {
    const bus = createBus(
      params,
      async () => new Response("test-secret", { status, headers: { "retry-after": "17" } }),
    );
    await expect(bus.catalog("1")).rejects.toMatchObject({
      kind,
      retryAfterSeconds: status === 429 ? 17 : undefined,
    });
  });
});
describe("BUS transport failures", () => {
  it("does not leak transport errors", async () => {
    const bus = createBus(params, async () => {
      throw new Error(params.key);
    });
    await expect(bus.catalog("1")).rejects.toMatchObject({ message: "transport" });
  });
  it("aborts on timeout", async () => {
    const bus = createBus(
      { ...params, timeoutMs: 10 },
      (_, opt) =>
        new Promise((_, reject) => {
          opt.signal?.addEventListener("abort", () => reject(Error()));
        }),
    );
    await expect(bus.catalog("1")).rejects.toThrow("timeout");
  });
  it("distinguishes invalid responses from empty results", async () => {
    expect(await createBus(params, json(empty)).catalog("1")).toEqual({ items: [], total: 0 });
    for (const value of [null, { ...empty, count: 1 }, { ...empty, results: [{}] }]) {
      await expect(createBus(params, json(value)).catalog("1")).rejects.toThrow("invalid-response");
    }
    await expect(
      createBus(params, async () => new Response("not json")).catalog("1"),
    ).rejects.toThrow("invalid-response");
    await expect(createBus(params, json({ id: "3", name: "X" })).service("1", "2")).rejects.toThrow(
      "invalid-response",
    );
  });
});

it("Protokolliert nur technische Fehlermerkmale bei abgewiesenen Suchanfragen", async () => {
  const log = vi.fn();
  const bus = createBus(
    params,
    async () =>
      new Response("vertrauliche Antwort", { status: 429, headers: { "retry-after": "9" } }),
    log,
  );
  await expect(bus.search("Suchgeheimnis", "123456789", 0, 20, "en")).rejects.toThrow("rate-limit");
  expect(log).toHaveBeenCalledWith(
    expect.any(Number),
    true,
    {
      timestamp: expect.stringMatching(/Z$/),
      request: { operation: "pstExtended/find", method: "GET", state: "BB", language: "en" },
      response: { status: 429, kind: "rate-limit", retryAfterSeconds: 9 },
    },
    429,
  );
  expect(JSON.stringify(log.mock.calls[0]?.[2])).not.toMatch(
    /Suchgeheimnis|123456789|vertrauliche Antwort|test-secret/,
  );
});
it("Erkennt eine falsche Kennung trotz HTTP 200 ohne Kennungen zu protokollieren", async () => {
  const log = vi.fn();
  const bus = createBus(params, json({ id: "556", name: "Privat" }), log);
  await expect(bus.service("555", "12")).rejects.toThrow("invalid-response");
  expect(log.mock.calls[0]?.[2]).toMatchObject({
    request: { operation: "pstExtended/{id}" },
    response: { status: 200, kind: "invalid-response" },
  });
  expect(JSON.stringify(log.mock.calls[0]?.[2].request)).not.toMatch(/555|556|Privat|test-secret/);
});

it("übernimmt nur lesbare Kurztexte aus einem einzigen Suchabruf", async () => {
  const teasers = [
    '<p>Für&nbsp;Sie &amp; <a href="https://example.org">Ihre Familie</a></p><script>weg()</script><style>weg</style>',
    null,
    {},
    42,
    "  ",
    "<p>Titel   5</p>",
    undefined,
    `Ein Satz. ${"lang ".repeat(60)}`,
  ];
  const results = teasers.map((teaser, i) => ({
    object: { id: String(i), name: `Titel ${i}`, teaser, extra: "intern" },
  }));
  const fetcher = vi.fn(json({ count: results.length, totalCount: results.length, results }));
  const bus = createBus(params, fetcher);
  const response = await bus.search("Titel", "10547");
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(response.total).toBe(results.length);
  expect(response.items[0]).toEqual({
    id: "0",
    name: "Titel 0",
    summary: "Für Sie & Ihre Familie",
  });
  for (let i = 1; i <= 6; i++)
    expect(response.items[i]).toEqual({ id: String(i), name: `Titel ${i}` });
  expect(response.items.at(-1)?.summary).toMatch(/^Ein Satz\.( lang)+…$/);
  expect(response.items.at(-1)?.summary?.length).toBeLessThanOrEqual(210);
  expect((await bus.catalog("10547")).items[0]).toEqual({ id: "0", name: "Titel 0" });
});

it("bevorzugt den Teaser-Block in der Suchantwort und behält bei unbrauchbaren Blöcken den Auszug", async () => {
  const block = (text: unknown) => ({ type: { key: "TEASER" }, text });
  const complete = block(
    '<p>Ihr <a href="https://amt.example">Anliegen</a></p><script>weg()</script>',
  );
  const results = [
    [null, { type: { key: "KURZTEXT" }, text: "Andere Angaben" }, complete, complete],
    [block("Titel"), block(" ")],
    [block(42)],
    "defekt",
    [block("<b>Nur im Block</b>")],
  ].map((textBlocks, i) => ({
    object: { id: String(i), name: "Titel", textBlocks, teaser: i === 4 ? undefined : "Auszug..." },
  }));
  const fetcher = vi.fn(json({ count: results.length, totalCount: results.length, results }));
  const response = await createBus(params, fetcher).search("Titel", "10547");
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(response.items.map((item) => item.summary)).toEqual([
    "Ihr Anliegen",
    "Auszug...",
    "Auszug...",
    "Auszug...",
    "Nur im Block",
  ]);
  expect(Object.keys(response.items[0] ?? {}).sort()).toEqual(["id", "name", "summary"]);
});

it("vermischt englische Suchergebnisse nicht mit deutschen Teasern", async () => {
  const bus = createBus({ mode: "fixture" });
  const response = await bus.search("Apply", "10547", 0, 20, "en");
  expect(response.items.map((item) => item.summary)).toEqual([
    "Get help with your housing costs.",
    undefined,
  ]);
});
