import { officeView } from "@sva/bus/detail";
import { collectPages, directoryInitial as initial } from "@sva/bus/pages";
import { getRequestHeader } from "@tanstack/react-start/server";
import { requestPortal, resolvePortal, withOfficeMap } from "./registry.server";

type Bus = Pick<
  ReturnType<ReturnType<typeof requestPortal>["connect"]>,
  "officeDirectory" | "officeDetail"
>;
type RecordRow = Awaited<ReturnType<Bus["officeDirectory"]>>["items"][number];
const sort = new Intl.Collator("de", { numeric: true });

const label = (o: RecordRow) => JSON.stringify([o.name, o.placename]);

async function readProfile(bus: Bus, id: string, all: RecordRow[]) {
  const row = await bus.officeDetail(id);
  const host = getRequestHeader("host") ?? "";
  const { fixture } = requestPortal();
  const point = fixture ? undefined : resolvePortal?.(host)?.officeCoordinate(id);
  const parent = all.find((p) => p.id === row.parentId && p.id !== id);
  return {
    ...withOfficeMap(officeView(row), host, point, fixture),
    parent: parent ? { id: parent.id, name: parent.name } : null,
  };
}

export async function readOfficeDirectory(
  bus: Bus,
  area: string,
  offset: number,
  officeId?: string,
  letter?: string,
) {
  const all = await collectPages((start) => bus.officeDirectory(area, start, 500));
  const labels = new Map<string, number>();
  const officeLetters = new Set<string>();
  for (const entry of all) {
    labels.set(label(entry), (labels.get(label(entry)) ?? 0) + 1);
    const first = initial(entry.name);
    if (first) officeLetters.add(first);
  }
  const entries = all
    .filter((row) => !letter || initial(row.name) === letter)
    .sort(
      (a, b) =>
        sort.compare(a.name, b.name) ||
        sort.compare(a.placename ?? "", b.placename ?? "") ||
        sort.compare(a.id, b.id),
    );
  const officeTotal = entries.length;
  const officeOffset =
    20 * Math.min(Math.floor(offset / 20), Math.max(0, Math.ceil(officeTotal / 20) - 1));
  // Ein Standort belegt keine Zuständigkeit. Auch Direktlinks müssen zum gewählten Gebiet gehören.
  const officeMissing = !!officeId && !all.some((item) => item.id === officeId);
  const officeDetail = officeId && !officeMissing ? await readProfile(bus, officeId, all) : null;
  const officeItems = officeId
    ? []
    : entries
        .slice(officeOffset, officeOffset + 20)
        .map((o) => ({ ...o, duplicate: (labels.get(label(o)) ?? 0) > 1 }));
  return {
    officeItems,
    officeDetail,
    officeOffset,
    officeTotal,
    officeMissing,
    officeLetters: [...officeLetters],
  };
}
