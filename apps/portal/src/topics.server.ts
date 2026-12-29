import { collectPages, type configuredBus, directoryPage } from "@sva/bus/server";

type Bus = Pick<ReturnType<typeof configuredBus>, "catalog" | "categories">;
type Category = Awaited<ReturnType<Bus["categories"]>>["items"][number];
type Entry = { id: string; name: string };

function entry({ id, name }: Entry) {
  return { id, name };
}

function ancestorsOf(selected: Category, byId: Map<string, Category>, root: string) {
  const seen = new Set<string>();
  const trail: Entry[] = [];
  let node: Category | undefined = selected;
  while (node) {
    if (seen.has(node.id)) return null;
    seen.add(node.id);
    trail.unshift(entry(node));
    node = node.parentId ? byId.get(node.parentId) : undefined;
  }
  const start = trail.findIndex(({ id }) => id === root);
  return start < 0 ? [] : trail.slice(start);
}

function availableTopics(
  categories: Category[],
  local: Map<string, Entry>,
  byId: Map<string, Category>,
  root: string,
) {
  const active = new Set<string>();
  for (const category of categories) {
    if (!category.publicServiceTypes.some(({ id }) => local.has(id))) continue;
    for (const item of ancestorsOf(category, byId, root) ?? []) active.add(item.id);
  }
  return active;
}

// Die Themenzuordnungen können auch Leistungen außerhalb des örtlichen Katalogs enthalten.
export async function readTopics(bus: Bus, area: string, root: string, topic?: string, offset = 0) {
  const [categories, catalog] = await Promise.all([
    collectPages((start) => bus.categories(area, start, 500)),
    collectPages((start) => bus.catalog(area, start, 500)),
  ]);
  const byId = new Map(categories.map((item) => [item.id, item]));

  const selected = byId.get(topic ?? root);
  if (!selected) return [];
  const trail = ancestorsOf(selected, byId, root);
  if (!trail) throw new Error("Zyklische BUS-Themenzuordnung");
  if (trail[0]?.id !== root) return [];
  const local = new Map(catalog.map((item) => [item.id, item]));
  const active = availableTopics(categories, local, byId, root);
  if (!active.has(selected.id)) return [];
  const children = categories
    .filter((c) => c.parentId === selected.id && active.has(c.id))
    .sort(
      (a, b) =>
        (a.position ?? Number.MAX_SAFE_INTEGER) - (b.position ?? Number.MAX_SAFE_INTEGER) ||
        a.name.localeCompare(b.name, "de"),
    )
    .map(entry);
  const items = selected.publicServiceTypes.flatMap(({ id }) => local.get(id) ?? []);
  const list = await directoryPage(async () => ({ items, total: items.length }), undefined, offset);
  return [
    {
      ...entry(selected),
      ancestors: trail.slice(0, -1),
      children,
      items: list.items,
      total: list.total,
      offset: list.offset,
    },
  ];
}
