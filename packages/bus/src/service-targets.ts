// Fachliche Ziele kommen ausschließlich aus dem BUS. Keine Freigabeliste oder Netzabfrage.
export function busLink(value: unknown) {
  if (typeof value !== "string") return "";
  const href = value.trim();
  try {
    const { protocol } = new URL(href);
    return ["https:", "http:", "mailto:", "tel:"].includes(protocol) ? href : "";
  } catch {
    return "";
  }
}

type Action = { name: string; url: string; sourceIds: string[] };
const examples = new Map([
  ["8001", "miete"],
  ["8002", "eigentum"],
  ["8010", "gewerbe"],
]);

export function applications(
  rows: readonly Record<string, unknown>[],
  area: string,
  preview: boolean,
) {
  const unique = new Map<string, Action>();
  for (const row of rows) {
    const url = busLink(row.url);
    if (!url) continue;
    const name = typeof row.name === "string" && row.name.trim() ? row.name.trim() : url;
    const id = typeof row.id === "string" ? row.id : "";
    const key = JSON.stringify(
      [name, url, row.configurationParameters ?? []],
      (_field, value: unknown) =>
        value && typeof value === "object" && !Array.isArray(value)
          ? Object.fromEntries(
              Object.entries(value).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
            )
          : value,
    );
    const existing = unique.get(key);
    if (existing) {
      if (id && !existing.sourceIds.includes(id)) existing.sourceIds.push(id);
      continue;
    }
    unique.set(key, {
      name,
      url: preview
        ? `/beispiel.html?art=${encodeURIComponent(examples.get(id) ?? id)}&area=${encodeURIComponent(area)}`
        : url,
      sourceIds: id ? [id] : [],
    });
  }
  return { actions: [...unique.values()] };
}
