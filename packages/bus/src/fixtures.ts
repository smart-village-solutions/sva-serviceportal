import { topicFixtures } from "./topic-fixtures.ts";

// Synthetische Beispiele ohne externe Aktionen.
const services = [
  { id: "101688305", name: "Wohngeld erstmalig oder neu beantragen" },
  { id: "100036813", name: "Gewerbe anmelden" },
  { id: "109331308", name: "Personalausweis beantragen" },
  { id: "108306159", name: "Sondernutzung von Straßen" },
  { id: "108551125", name: "Hund anmelden" },
  { id: "123808390", name: "Kraftfahrzeug außer Betrieb setzen" },
  { id: "99031", name: "Wohnsitz anmelden" },
];
const street = { id: "102004875", name: "Streetworker" };
function localServices(params: URLSearchParams) {
  return params.get("areaId") === "10577" ? [...services, street] : services;
}
const towns = [
  ["10577", "Rathenow"],
  ["10688", "Falkensee"],
  ["10603", "Rhinow"],
  ["10654", "Nennhausen", "Amt"],
  ["10659", "Nennhausen", "Gemeinde", "Nennhausen"],
  ["10578", "Semlin", "Ortsteil", "Rathenow"],
  ["10608", "Nauen"],
  ["10678", "Wustermark"],
  ["10651", "Brieselang"],
  ["10640", "Premnitz"],
  ["99999", "Fremdort"],
].map(([id = "", name = "", type = "Gemeinde", parent = "Havelland"]) => ({
  id,
  name,
  administrativeAddress:
    id === "10678"
      ? {
          address: "Beispielverwaltung Wustermark, Musterweg 1",
          website: "https://www.wustermark.de/",
        }
      : undefined,
  areaType: { name: type },
  parent: { name: parent },
}));
const english = [
  { id: "101688305", name: "Apply for housing benefit" },
  { id: "100036813", name: "Register a business" },
  { id: "109331308", name: "Apply for an identity card" },
];
const contacts: Record<string, string> = {
  "108551125:10659": "Amt Nennhausen",
  "123808390:10577": "Kreiszulassungsstelle",
  "101688305:10578": "Teststelle Semlin",
  "101688305:10608": "Teststelle Nauen",
  "101688305:10577": "Landkreis Havelland · Sachgebiet 50.1",
  "101688305:10688": "Stadt Falkensee · 144 Wohnen",
  "100036813:10603": "Stadt Rathenow · Ordnung und Gewerbe",
  "100036813:10577": "Stadt Rathenow · Ordnung und Gewerbe",
};
function directoryExamples(area: string | null) {
  if (area === "10688")
    return [{ id: "7100", name: "Beispielstelle Falkensee", placename: "Falkensee" }];
  if (area !== "10577" && area !== "10547") return [];
  return Array.from({ length: 21 }, (_, i) => ({
    id: String(7001 + i),
    name: `Beispielstelle ${String(i + 1).padStart(2, "0")}`,
    placename: "Rathenow",
  }));
}
function directoryResponse(path: string, params: URLSearchParams, offset: number, limit: number) {
  if (path === "ou/findByArea") {
    const items = directoryExamples(params.get("areaId"));
    const results = items.slice(offset, offset + limit).map((object) => ({ object }));
    return Response.json({ count: results.length, totalCount: items.length, results });
  }
  const entry = [...directoryExamples("10577"), ...directoryExamples("10688")].find(
    (x) => path === `ou/${x.id}`,
  );
  if (!entry) return new Response(null, { status: 404 });
  return Response.json({
    ...entry,
    parentId: entry.id === "7001" ? "7002" : undefined,
    addresses: [
      {
        wheelchairAccessible: true,
        elevator: false,
        parkingLots: [{ type: { name: "Besucherparkplatz" }, count: 2, feeApply: false }],
        transportationStops: [
          { name: "Marktplatz", lines: [{ type: { name: "Bus" }, name: "17" }] },
        ],
        street: "Beispielweg",
        houseNumber: "7",
        zipcode: "00000",
        area: { name: entry.placename },
      },
    ],
    communications: [{ type: { name: "Telefon" }, value: "03385 000000" }],
    openingHours: "Montag 08:00 – 12:00",
  });
}
function contextFixture(path: string, params: URLSearchParams, language: string) {
  if (path === "person/find") return Response.json({ count: 0, totalCount: 0, results: [] });
  if (path === "common/onlineApplicationLink") return Response.json([]);
  if (path === "os/findByCompetence")
    return Response.json({ count: 0, totalCount: 0, results: [] });
  if (path === "pst/startsWith") {
    const letter = params.get("startsWith") ?? "";
    const results = (language === "en" ? english : localServices(params))
      .filter((x) => x.name.startsWith(letter))
      .map((object) => ({ object }));
    return Response.json({ count: results.length, totalCount: results.length, results });
  }
  if (language === "en" && path === "pstExtended/108306159")
    return Response.json({
      id: "108306159",
      name: "Special use of roads",
      teaser: "Road use information",
      textBlocks: [
        { type: { key: "Volltext", name: "Description" }, text: "Road use requires a permit." },
      ],
    });
}
function fixtureTeaser(id: string, language: string) {
  if (language === "en")
    return id === "101688305" ? { teaser: "Get help with your housing costs." } : {};
  if (id === "101688305")
    return {
      teaser: "Zuschuss...",
      textBlocks: [
        {
          type: { key: "TEASER" },
          text: "<p>Sie können einen <strong>Zuschuss</strong> zu Ihren Wohnkosten beantragen.</p>",
        },
      ],
    };
  return id === "100036813"
    ? { teaser: "Melden Sie den Beginn Ihrer gewerblichen Tätigkeit an." }
    : {};
}
export function fixtureResponse(url: URL, language = "de") {
  const params = url.searchParams;
  const q = (params.get("searchWord") ?? params.get("searchWords") ?? "").toLocaleLowerCase("de");
  const offset = Number(params.get("offset")),
    limit = Number(params.get("limit"));
  const path = url.pathname.slice("/api/v1/".length);
  const extra = contextFixture(path, params, language);
  if (extra) return extra;
  if (path === "pstCategory/find") return topicFixtures(url);
  if (path.startsWith("ou/") && path !== "ou/findByCompetence")
    return directoryResponse(path, params, offset, limit);
  if (path.startsWith("pstExtended/") && path !== "pstExtended/find") {
    return exampleService(path, params);
  }
  let rows: ((typeof services)[number] & Record<string, unknown>)[] =
    path === "pstExtended/find" && language === "en" ? english : localServices(params);
  if (path === "political-area/search") rows = towns;
  else if (path === "ou/findByCompetence") {
    rows = officeExamples(params);
  } else if (path === "form/find") rows = formExamples(params);
  else if (path !== "pstExtended/find" && path !== "pst/find")
    return new Response(null, { status: 404 });
  if (path === "pstExtended/find") {
    rows = rows.map((row) => ({ ...row, ...fixtureTeaser(row.id, language) }));
  }
  const all = rows.filter((s) =>
    path === "political-area/search" && q === "14641"
      ? ["10608", "10678"].includes(s.id)
      : s.name.toLocaleLowerCase("de").includes(q),
  );
  const selected = all.slice(offset, offset + limit);
  const counts = { totalCount: all.length, count: selected.length };
  return Response.json(
    path === "political-area/search"
      ? { ...counts, values: selected }
      : { ...counts, results: selected.map((object) => ({ object })) },
  );
}

function localExample(area: string | null) {
  let city = "";
  if (area === "10577") city = "Rathenow";
  else if (area === "10688") city = "Falkensee";
  const block = (key: string, name: string, body: string) => ({ type: { key, name }, text: body });
  const rent = {
    id: "8001",
    name: "Wohngeld Mietzuschuss Erstantrag",
    url: "https://serviceportal.gemeinsamonline.de/Onlinedienste/Service/Entry/WOGEMIZUEA",
    configurationParameters: [],
  };
  const owner = {
    id: "8002",
    name: "Wohngeld Lastenzuschuss Erstantrag",
    url: "https://serviceportal.gemeinsamonline.de/Onlinedienste/Service/Entry/WOGELAZUEA",
    configurationParameters: [],
  };
  return {
    teaser: "Wohngeld ist ein Zuschuss...",
    textBlocks: [
      block(
        "TEASER",
        "Teaser",
        "Wohngeld ist ein Zuschuss zu den Wohnkosten. Wählen Sie den Ort Ihrer Wohnung, um die zuständige Stelle zu finden.",
      ),
      block(
        "LLGBESCHREIBUNG",
        "Beschreibung",
        "<p>Für Mietwohnungen gibt es den Mietzuschuss. Für selbst genutztes Wohneigentum kommt der Lastenzuschuss in Betracht.</p>",
      ),
      block(
        "VORAUSSETZUNG",
        "Voraussetzungen",
        "Die Wohngeldstelle prüft unter anderem die Haushaltsgröße, das Einkommen und die Wohnkosten.",
      ),
      block(
        "WASMITBRINGEN",
        "Erforderliche Unterlagen",
        "<p>Beispiele für Nachweise</p><ul><li>Einkommensnachweise</li><li>Mietvertrag oder Nachweis der Belastung</li></ul>",
      ),
      ...(city
        ? [
            block(
              "ZUSTSTELLE",
              "Örtlicher Hinweis",
              `Beispiel für ${city} · Die Kontaktdaten dienen nur zur Erprobung.`,
            ),
          ]
        : []),
    ],
    onlineServices:
      city || area === "10578" || area === "10608"
        ? [rent, ...(area === "10688" ? [{ ...rent, id: "8003" }] : []), owner]
        : [],
  };
}

const categories: Record<string, { id: string; name: string }[]> = {
  "101688305": [{ id: "109394482", name: "Wohnen und Umzug" }],
  "100036813": [{ id: "109397141", name: "Anmeldepflichten" }],
};

function exampleService(path: string, params: URLSearchParams) {
  const service = localServices(params).find((s) => s.id === path.split("/")[1]);
  return service
    ? Response.json({
        ...service,
        categories: categories[service.id] ?? [],
        ...examples(service.id, params.get("areaId")),
      })
    : new Response(null, { status: 404 });
}

function officeExamples(params: URLSearchParams) {
  const pair = [params.get("pstId"), params.get("areaId")].join(":");
  if (pair === "108306159:10651")
    return [
      { id: "7011", name: "Gemeinde Brieselang", optionalName: "Gemeindestraßen" },
      { id: "7012", name: "Straßenverwaltung", optionalName: "Landesstraßen" },
    ];
  if (pair === "123808390:10688")
    return [
      { id: "7013", name: "Kreiszulassungsstelle" },
      { id: "7014", name: "Landkreis Havelland" },
    ];
  const name = contacts[`${params.get("pstId")}:${params.get("areaId")}`];
  let city = "Rathenow";
  if (params.get("areaId") === "10659") city = "Nennhausen";
  else if (params.get("areaId") === "10688") city = "Falkensee";
  return name
    ? [
        {
          id: "7001",
          name,
          communications: [
            { type: { name: "Telefon" }, value: "+49 0000 123-45" },
            { type: { name: "Mail" }, value: `kontakt@${city.toLowerCase()}.example` },
          ],
          addresses: [
            {
              type: { name: "Adresse" },
              street: "Beispielstraße",
              houseNumber: "1",
              area: { name: city },
            },
          ],
          openingHours: "<p>Beispiel · Montag 9 bis 12 Uhr&nbsp;</p><p>Dienstag geschlossen</p>",
        },
      ]
    : [];
}
function formExamples(params: URLSearchParams) {
  if (params.get("pstId") !== "100036813" || params.get("areaId") !== "10577") return [];
  return [
    { id: "108551111", name: "Gewerbeanmeldung" },
    { id: "108551107", name: "Beiblatt zur Gewerbeanmeldung" },
  ].map((row) => ({
    ...row,
    localForm: true,
    links: [{ url: `https://include-bb.zfinder.de/IWFileLoader?tsaid_fileId=${row.id}&` }],
  }));
}
function examples(id: string, area: string | null) {
  if (id === "101688305") return localExample(area);
  if (id === "100036813" && area === "10640")
    return {
      fullyOnline: true,
      onlineServices: [
        {
          id: "8010",
          name: "Gewerbe online anmelden",
          url: "https://formulare.dikom-bb.de/metaform/Form-Solutions/sid/assistant/647dccb598c2ba47b256c69e",
          configurationParameters: [],
        },
      ],
    };
  if (id === "108306159")
    return {
      translatedLanguages: ["de_DE", "en"],
      textBlocks: [
        ["Volltext", "Für Container auf Gemeindestraßen gilt eine örtliche Regelung."],
        ["Kosten", "Beispielgebühr in Brieselang"],
      ].map(([name, text]) => ({
        type: { name, key: name },
        text: "Die Bedingungen richten sich nach der Straße.",
        specialisations: area === "10651" ? [{ restrictedArea: "Gemeinde Brieselang", text }] : [],
      })),
    };
  return { teaser: "Informationen zur Leistung und zu örtlichen Anlaufstellen." };
}
