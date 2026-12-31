import type { BusClient } from "@sva/bus/client.server";
import { collectPages, directoryPage } from "@sva/bus/pages";

type Bus = Pick<BusClient, "catalog" | "categories">;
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

async function source(bus: Bus, area: string) {
  const [categories, catalog] = await Promise.all([
    collectPages((start) => bus.categories(area, start, 500)),
    collectPages((start) => bus.catalog(area, start, 500)),
  ]);
  return {
    categories,
    local: new Map(catalog.map((item) => [item.id, item])),
    byId: new Map(categories.map((item) => [item.id, item])),
  };
}
type Source = Awaited<ReturnType<typeof source>>;

function branchServices({ categories, local, byId }: Source, root: string) {
  const branches = new Map<string, Set<string>>();
  for (const category of categories) {
    const services = category.publicServiceTypes.filter((item) => local.has(item.id));
    if (!services.length) continue;
    for (const node of ancestorsOf(category, byId, root) ?? []) {
      const ids = branches.get(node.id) ?? new Set<string>();
      for (const item of services) ids.add(item.id);
      branches.set(node.id, ids);
    }
  }
  return branches;
}
function childrenOf(data: Source, root: string, selected: string) {
  const branches = branchServices(data, root);
  if (!branches.has(selected)) return null;
  const children = new Map<string, Category[]>();
  for (const category of data.categories) {
    if (!category.parentId || !branches.has(category.id)) continue;
    const siblings = children.get(category.parentId) ?? [];
    siblings.push(category);
    children.set(category.parentId, siblings);
  }
  for (const siblings of children.values())
    siblings.sort(
      (a, b) =>
        (a.position ?? Number.MAX_SAFE_INTEGER) - (b.position ?? Number.MAX_SAFE_INTEGER) ||
        a.name.localeCompare(b.name, "de"),
    );
  return (children.get(selected) ?? []).map((child) => {
    const ids = branches.get(child.id) ?? new Set<string>();
    const subtopics = children.get(child.id);
    const examples =
      subtopics?.map((item) => item.name) ??
      Array.from(ids, (id) => data.local.get(id)?.name ?? "");
    return {
      ...entry(child),
      count: ids.size,
      examples: [...new Set(examples)].filter((name) => name && name !== child.name).slice(0, 3),
    };
  });
}
export async function topicPreview(
  bus: Bus,
  area: string,
  roots: { privat: string; unternehmen: string },
) {
  const data = await source(bus, area);
  return {
    privat: childrenOf(data, roots.privat, roots.privat) ?? [],
    unternehmen: childrenOf(data, roots.unternehmen, roots.unternehmen) ?? [],
  };
}

export async function readTopics(bus: Bus, area: string, root: string, topic?: string, offset = 0) {
  const data = await source(bus, area);
  const selected = data.byId.get(topic ?? root);
  if (!selected) return [];
  const trail = ancestorsOf(selected, data.byId, root);
  if (!trail) throw new Error("Zyklische BUS-Themenzuordnung");
  if (trail[0]?.id !== root) return [];
  const children = childrenOf(data, root, selected.id);
  if (!children) return [];
  const items = selected.publicServiceTypes.flatMap(({ id }) => data.local.get(id) ?? []);
  const list = await directoryPage(
    () => Promise.resolve({ items, total: items.length }),
    undefined,
    offset,
  );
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
