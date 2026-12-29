type Entry = { id: string; name: string };
// Satzzeichen und Ziffern am Titelanfang sind keine auswählbaren Buchstaben.
export function directoryInitial(name: string) {
  return name.normalize("NFD").toUpperCase().match(/[A-Z]/)?.[0];
}
export async function collectPages<T extends Entry>(
  load: (offset: number) => Promise<{ items: T[]; total: number }>,
  pageSize = 500,
) {
  const rows = new Map<string, T>();
  let offset = 0;
  let expected: number | undefined;
  for (let page = 0; page < 100; page++) {
    const { items, total } = await load(offset);
    // Ein Wechsel der Gesamtzahl kann die Zuordnung der Folgezeilen verschieben.
    expected ??= total;
    if (expected !== total) break;
    for (const item of items) if (!rows.has(item.id)) rows.set(item.id, item);
    offset += items.length;
    // Bei inklusivem Offset wiederholt sich der letzte Eintrag der ersten Seite.
    // Am exakten Seitenende kann daher noch eine letzte ID ausstehen.
    const checkTail =
      page > 0 && offset === total && rows.size < total && items.length === pageSize;
    if (offset >= total && !checkTail) return [...rows.values()];
    if (!items.length) break;
  }
  throw new Error("Unvollständige BUS-Liste");
}
export async function directoryPage(
  load: (offset: number) => Promise<{ items: Entry[]; total: number }>,
  letter?: string,
  offset = 0,
) {
  const all = await collectPages(load);
  const initial = directoryInitial;
  const letters = [...new Set(all.map((x) => initial(x.name) ?? ""))];
  const entries = all
    .filter((x) => !letter || initial(x.name) === letter)
    .sort((a, b) => a.name.localeCompare(b.name, "de") || a.id.localeCompare(b.id));
  const start = Math.min(
    Math.floor(offset / 20) * 20,
    Math.max(0, Math.floor((entries.length - 1) / 20) * 20),
  );
  return {
    letterRows: letter && entries.length > 20 ? entries : undefined,
    letters,
    items: entries.slice(start, start + 20),
    total: entries.length,
    offset: start,
  };
}
