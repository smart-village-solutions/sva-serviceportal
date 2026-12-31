// Nur der isolierte HTTP-Testdienst verwendet diese Datensätze.
const method = "Prüfantrag";
const url = "http://127.0.0.1:4194/beispiel.html";
function list(rows: unknown[]) {
  return Response.json({
    count: rows.length,
    totalCount: rows.length,
    results: rows.map((object) => ({ object })),
  });
}
function people(pstId: string, areaId: string) {
  const scope = {
    publicServiceType: { id: pstId },
    areas: [{ id: areaId }],
    competenceCriterias: [],
    miscCriterias: [],
  };
  const person = {
    visible: true,
    anonymize: false,
    organisationalUnits: [{ id: "881" }],
    competences: [scope],
    communication: [{ type: { name: "Mail" }, value: "kontakt@example.org" }],
  };
  return list([
    { ...person, id: "person-a", lastName: "Testkontakt" },
    { ...person, id: "person-b", lastName: "Verborgen", visible: false },
    { ...person, id: "person-c", lastName: "Anonymisiert", anonymize: true },
    {
      ...person,
      id: "person-d",
      lastName: "Fremdgebiet",
      competences: [{ ...scope, areas: [{ id: "42" }] }],
    },
    { ...person, id: "person-e", lastName: "Fremdstelle", organisationalUnits: [{ id: "99" }] },
    {
      ...person,
      id: "person-f",
      lastName: "Zusatzkriterium",
      competences: [{ ...scope, competenceCriterias: ["A–C"] }],
    },
  ]);
}
function sample(id: string) {
  return Response.json({
    id,
    name: "Prüfleistung · synthetische Daten",
    textBlocks: [
      {
        type: { key: "FRISTEN", name: "Fristen" },
        text: "<p>Hinweis<br>Zusatz</p><table><tr><th>Fall</th><th>Angabe</th></tr><tr><td>A</td><td>B</td></tr></table>",
      },
      { type: { key: "GEBUEHREN", name: "Kosten" }, text: "Es können Gebühren entstehen." },
    ],
    charges: [
      ...["eins", "zwei", "eins"].map((path, i) => ({
        name: "Gebühr",
        amount: i + 1,
        currency: "EUR",
        chargeSpecificationUrl: `https://amt.example/${path}`,
      })),
      { restrictedArea: "Stadt Rathenow", lowerLimit: 5, upperLimit: 25, currency: "EUR" },
      { restrictedArea: "Stadt Falkensee", amount: 40, currency: "EUR" },
    ],
    periods: [
      { name: "Geltungsdauer", timeSpan: 6, periodUnit: "JAHR", note: "unter 24" },
      { name: "Geltungsdauer", timeSpan: 10, periodUnit: "JAHR", note: "ab 24" },
      { dateFrom: "2027-01-01", dateTo: "2027-02-01" },
    ],
    servicePeriods: [{ timeSpan: 1, timeSpanTo: 4, periodUnit: "TAG" }],
    onlineServices: [
      { id: "882", name: method, url, configurationParameters: [{ value: "nur-intern" }] },
    ],
  });
}
export function certificationData(input: URL) {
  const path = input.pathname.slice("/api/v1/".length);
  const id = path.startsWith("pstExtended/") ? path.split("/")[1] : input.searchParams.get("pstId");
  if (id !== "99009" && id !== "99010") return;
  const area = input.searchParams.get("areaId") ?? "";
  switch (path) {
    case "pstExtended/99009":
    case "pstExtended/99010":
      return sample(id);
    case "ou/findByCompetence":
      return list([{ id: "881", name: "Prüfstelle", openingHours: "Montag 09:00 – 12:00" }]);
    case "person/find":
      return people(id, area);
    case "form/find":
      return list([
        { id: "883", name: "Zentrales Formular", links: [{ url: `${url}?art=zentral` }] },
        {
          id: "884",
          name: "Örtliches Formular",
          localForm: true,
          links: [{ url: `${url}?art=lokal` }],
        },
      ]);
    case "common/onlineApplicationLink":
      return id === "99010"
        ? new Response("interner-fehlertext", { status: 503 })
        : Response.json([
            { name: method, url: `${url}?gebiet=${area}&art=antrag%20stellen#formular` },
          ]);
    case "os/findByCompetence":
      return list([
        {
          id: "882",
          name: method,
          identificationTypes: [{ name: "Testausweis", notPublic: false }],
          supportedLanguages: ["de", "en"],
          trustLevel: "HOCH",
          onlinePaymentRequired: "TRUE",
        },
      ]);
  }
}
