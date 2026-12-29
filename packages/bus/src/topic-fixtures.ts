export function topicFixtures(url: URL) {
  const topics = [
    { id: "109394461", name: "Lebenslagen für Bürgerinnen und Bürger" },
    { id: "109397139", name: "Geschäftslagen für Unternehmen" },
    { id: "109394480", name: "Bauen und Wohnen", parentId: "109394461", position: 2 },
    {
      id: "109397140",
      name: "Unternehmensstart und Gewerbezulassung",
      parentId: "109397139",
      position: 0,
    },
    {
      id: "109394482",
      name: "Wohnen und Umzug",
      parentId: "109394480",
      position: 1,
      publicServiceTypes: [{ id: "101688305", name: "Wohngeld erstmalig oder neu beantragen" }],
    },
    {
      id: "109397141",
      name: "Anmeldepflichten",
      parentId: "109397140",
      position: 0,
      publicServiceTypes: [{ id: "100036813", name: "Gewerbe anmelden" }],
    },
    {
      id: "90001",
      name: "Beratung",
      parentId: "109394461",
      position: 1,
      publicServiceTypes: [{ id: "102004875", name: "Streetworker" }],
    },
  ];
  const start = Number(url.searchParams.get("offset"));
  const limit = Number(url.searchParams.get("limit"));
  const results = topics.slice(start, start + limit).map((object) => ({ object }));
  return Response.json({ count: results.length, totalCount: topics.length, results });
}
