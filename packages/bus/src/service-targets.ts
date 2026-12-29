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

function actionKey(name: string, url: string, parameters: unknown) {
  return JSON.stringify([name, url, parameters ?? []], (_field, value: unknown) =>
    value && typeof value === "object" && !Array.isArray(value)
      ? Object.fromEntries(
          Object.entries(value).sort(([a], [b]) => {
            if (a === b) return 0;
            return a < b ? -1 : 1;
          }),
        )
      : value,
  );
}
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
    const key = actionKey(name, url, row.configurationParameters);
    const action: Action = unique.get(key) ?? {
      name,
      url: preview
        ? `/beispiel.html?art=${encodeURIComponent(examples.get(id) ?? id)}&area=${encodeURIComponent(area)}`
        : url,
      sourceIds: [],
    };
    if (id && !action.sourceIds.includes(id)) action.sourceIds.push(id);
    unique.set(key, action);
  }
  return { actions: [...unique.values()] };
}
