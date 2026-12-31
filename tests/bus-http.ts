import { createServer, type ServerResponse } from "node:http";
import { setTimeout as delay } from "node:timers/promises";
import { fixtureResponse } from "../packages/bus/src/fixtures.ts";
import { certificationData } from "./certification-data.ts";

export const testKey = "synthetic-http-test";
type Scenario = "normal" | "changed" | "offline" | "limited" | "invalid" | "links";
function simulate(url: URL, scenario: Scenario) {
  if (url.pathname !== "/api/v1/ou/findByCompetence") return;
  switch (scenario) {
    case "changed":
      return Response.json({
        totalCount: 1,
        count: 1,
        results: [{ object: { id: "7002", name: "Andere Stelle" } }],
      });
    case "links":
      return Response.json({
        totalCount: 1,
        count: 1,
        results: [
          {
            object: {
              id: "7001",
              name: "Landkreis Havelland · Sachgebiet 50.1",
              communications: [{ value: "https://example.org/changed" }],
            },
          },
        ],
      });
    case "offline":
      return new Response(null, { status: 503 });
    case "limited":
      return new Response(null, { status: 429 });
    case "invalid":
      return Response.json({ count: 0, totalCount: 1, results: [] });
  }
}
function answer(url: URL, lang: string | undefined, scenario: Scenario) {
  const input = url.searchParams.get("searchWord");
  if (url.pathname === "/api/v1/pstExtended/find" && input === "probe-share-74e9") {
    if (url.searchParams.get("areaId") !== "10577") return new Response(null, { status: 400 });
    url.searchParams.set("searchWord", "Wohngeld");
  }
  if (input === "probe-share-error") return new Response(null, { status: 503 });
  return simulate(url, scenario) ?? fixtureResponse(url, lang);
}

async function sendExample(url: URL, origin: string, response: Response, res: ServerResponse) {
  if (
    url.pathname === "/api/v1/pstExtended/101688305" &&
    url.searchParams.get("areaId") === "10577"
  ) {
    const detail = await response.json();
    detail.onlineServices = [
      { id: "1", name: "Testziel", url: `${origin}/test-target` },
      ...detail.onlineServices,
    ];
    res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(detail));
    return;
  }
  res.writeHead(response.status, { "content-type": "application/json" }).end(await response.text());
}
export async function startBus(scenario: Scenario = "normal", counterExample = false) {
  const versions = new Map<string, number>();
  const recovered = new Set<string>();
  const server = createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    if (url.pathname === "/test-target") {
      res.writeHead(200, { "content-type": "text/plain; charset=utf-8" }).end("Testziel");
      return;
    }
    if (!authorized(req, url)) {
      res.writeHead(403).end();
      return;
    }
    const q = url.searchParams.get("searchWord");
    if (simulateFailure(q, url, res, recovered)) return;
    if (q === "test-delay") {
      await delay(250);
      url.searchParams.set("searchWord", "Wohngeld");
    }
    if (q === "test-pages") {
      const results = samplePage(url);
      res
        .writeHead(200, { "content-type": "application/json" })
        .end(JSON.stringify({ totalCount: 23, count: results.length, results }));
      return;
    }
    if (officeUnavailable(url)) {
      res.writeHead(503).end();
      return;
    }
    const response = await exampleAnswer(
      url,
      req.headers["accept-language"],
      scenario,
      counterExample,
      versions,
    );

    await sendExample(url, origin, response, res);
  });
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const addr = server.address();
  if (!addr || typeof addr === "string") throw new Error("Lokale Adresse fehlt");
  const origin = `http://127.0.0.1:${addr.port}`;
  return {
    origin,
    close: () => {
      server.close();
      server.closeAllConnections();
    },
  };
}

function samplePage(url: URL) {
  const offset = Number(url.searchParams.get("offset"));
  const results = Array.from({ length: offset === 0 ? 20 : 2 }, (_, i) => ({
    object: { id: String(9000 + offset + i), name: `Testleistung ${1 + offset + i}` },
  }));
  if (offset === 20) results.unshift({ object: { id: "9019", name: "Testleistung 20" } });
  return results;
}

function authorized(req: import("node:http").IncomingMessage, url: URL) {
  return (
    req.method === "GET" &&
    url.pathname.startsWith("/api/v1/") &&
    req.headers["x-api-key"] === testKey &&
    req.headers["x-federal-state"] === "BB"
  );
}

function officeUnavailable(url: URL) {
  return (
    url.pathname === "/api/v1/ou/findByCompetence" &&
    url.searchParams.get("pstId") === "101688305" &&
    url.searchParams.get("areaId") === "10640"
  );
}

function simulateFailure(
  q: string | null,
  url: URL,
  res: import("node:http").ServerResponse,
  recovered: Set<string>,
) {
  if (q?.startsWith("test-recover-")) {
    if (!recovered.has(q)) {
      recovered.add(q);
      res.writeHead(429, { "retry-after": "2" }).end();
      return true;
    }
    url.searchParams.set("searchWord", "Wohngeld");
  }
  if (q === "test-limit") {
    res.writeHead(429, { "retry-after": "3" }).end();
    return true;
  }
  if (q === "test-error") {
    res.writeHead(503).end();
    return true;
  }
  if (q === "test-format") {
    res.writeHead(200).end("{}");
    return true;
  }
  return false;
}

function structuredExample(url: URL) {
  if (url.pathname.endsWith("/pstExtended/99008"))
    return Response.json({
      id: "99008",
      name: "Beispiel mit Verweisen",
      furtherPstObjectsWithActivity: [
        { id: "99008", name: "Selbstverweis" },
        { id: "101688305", name: "Wohngeld erstmalig oder neu beantragen" },
      ],
      furtherPstObjectsWithActivityAndDetail: [
        { id: "101688305", name: "Doppelter Verweis" },
        { id: "foo", name: "Ungültig" },
      ],
      relatedPublicServiceTypes: [{ id: "99006", name: "Verzeichnis" }],
    });
  if (url.pathname.endsWith("/pstExtended/99007"))
    return Response.json({ id: "99007", name: "Beispiel ohne Beschreibung" });
  if (url.pathname.endsWith("/common/onlineApplicationLink")) return;
  if (["99007", "99008"].includes(url.searchParams.get("pstId") ?? ""))
    return Response.json({ count: 0, totalCount: 0, results: [] });
  if (url.pathname.endsWith("/pstExtended/99006"))
    return Response.json({
      id: "99006",
      name: "Verzeichnis",
      teaser: "Informationen zum Verzeichnis",
      furtherPstObjectsWithActivityAndDetail: [
        { id: "101688305", name: "Wohngeld erstmalig oder neu beantragen" },
      ],
      textBlocks: [
        {
          type: { key: "KURZTEXT", name: "Kurztext" },
          text: "<ul><li>Eintrag<ol><li>Detail</li></ol>Zusatz</li><li>Zweiter Punkt</li></ul>",
        },
        {
          type: { key: "URHEBER", name: "Urheber" },
          text: "Quelle",
          externalLinks: [{ name: "Original", url: "https://example.org/quellen" }],
        },
        { type: { key: "FREIGABE", name: "Freigabe durch" }, text: "Testamt" },
        { type: { key: "FREIGABEDATUM", name: "Freigabe am" }, text: "01.01.2026" },
      ],
    });
  if (url.pathname.endsWith("/ou/findByCompetence") && url.searchParams.get("pstId") === "99006") {
    const communications = [{ type: { name: "WWW" }, value: "https://example.org/liste" }];
    return Response.json({
      count: 2,
      totalCount: 2,
      results: [
        { object: { id: "801", name: "Liste der Stellen", communications } },
        { object: { id: "802", name: "Beratung", communications, openingHours: "Dienstag" } },
      ],
    });
  }
}
function versionedAnswer(path: string, versions: Map<string, number>) {
  const id = path.split("/").at(-1) ?? "";
  if (path.includes("/pstExtended/") && ["99004", "99005"].includes(id)) {
    const version = (versions.get(id) ?? 0) + 1;
    versions.set(id, version);
    return version <= 2
      ? Response.json({ id, name: `Testfassung ${version}` })
      : new Response(null, { status: 503 });
  }
}
async function exampleAnswer(
  url: URL,
  lang: string | undefined,
  scenario: Scenario,
  counterExample: boolean,
  versions: Map<string, number>,
) {
  const example = certificationData(url) ?? structuredExample(url);
  if (example) return example;
  const version = versionedAnswer(url.pathname, versions);
  if (version) return version;
  const response = answer(url, lang, scenario);
  return counterExample ? alterAnswer(url, response) : response;
}
async function alterAnswer(url: URL, response: Response) {
  const path = url.pathname;
  if (path.endsWith("/pst/find") && url.searchParams.get("areaId") === "10577") {
    const entries = Array.from({ length: 20 }, (_, i) => ({
      id: String(8000 + i),
      name: `Sache ${i}`,
    }));
    const last = entries.at(-1);
    const results = (
      url.searchParams.get("offset") === "0"
        ? entries
        : [last, { id: "102004875", name: "Streetworker" }]
    ).map((object) => ({ object }));
    return Response.json({ totalCount: 22, count: results.length, results });
  }
  if (path.endsWith("/form/find") && url.searchParams.get("pstId") === "100036813") {
    const data = await response.json();
    for (const row of data.results) row.object.links = [{ url: "https://example.invalid/blocked" }];
    return Response.json(data);
  }
  if (path.endsWith("/ou/findByCompetence") && url.searchParams.get("pstId") === "108306159") {
    const data = await response.json();
    data.results.reverse();
    return Response.json(data);
  }
  return response;
}
