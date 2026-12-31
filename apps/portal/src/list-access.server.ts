import type { BusClient } from "@sva/bus/client.server";
import { serviceView } from "@sva/bus/detail";
import { applications } from "@sva/bus/service-targets";
import { blockedTargets } from "./blocked-targets.server";
import { resolveTargets } from "./service-context.server";

type Bus = Pick<BusClient, "service" | "applicationLinks">;

export async function listAccess(
  bus: Bus,
  area: string,
  id: string,
  portalId: string,
  fixture: boolean,
) {
  const [detail, links] = await Promise.all([
    bus.service(id, area),
    bus.applicationLinks(id, area),
  ]);
  return directAccess(detail, links, area, portalId, fixture);
}

type Detail = Awaited<ReturnType<Bus["service"]>>;
type Links = Awaited<ReturnType<Bus["applicationLinks"]>>;
function directAccess(
  detail: Detail,
  links: Links,
  area: string,
  portalId: string,
  fixture: boolean,
) {
  const targets = resolveTargets(detail.onlineServices ?? [], links, blockedTargets(portalId));
  const { actions } = applications(targets.chosen, area, fixture);
  const action = actions.length === 1 ? actions[0] : undefined;
  if (
    !action ||
    targets.linkBlocked ||
    targets.unresolved ||
    targets.chosen.some((row) => typeof row.url !== "string" || !/^https?:\/\//i.test(row.url))
  )
    return null;
  return { url: action.url, fullyOnline: detail.fullyOnline === true };
}

function summary(detail: Detail, area: string, local: boolean) {
  const view = serviceView({ ...detail, onlineServices: [] }, area, local, false);
  const text = (
    view.intro ||
    view.sections.find((s) => !s.localArea && s.key.toUpperCase() === "LLGBESCHREIBUNG")?.body ||
    ""
  )
    .replace(/\s+/g, " ")
    .trim();
  if (text === detail.name) return "";
  if (text.length <= 210) return text;
  const prefix = text.slice(0, 207);
  const space = prefix.lastIndexOf(" ");
  return `${space < 0 ? prefix : prefix.slice(0, space)}…`;
}
export async function topicAccess(
  bus: Pick<BusClient, "service" | "applicationLinks" | "offices">,
  area: string,
  id: string,
  portalId: string,
  fixture: boolean,
  local: boolean,
) {
  const [detail, links, offices] = await Promise.all([
    bus.service(id, area).catch(() => null),
    local ? bus.applicationLinks(id, area).catch(() => null) : null,
    local ? bus.offices(id, area).catch(() => null) : null,
  ]);
  const office = offices?.total === 1 ? offices.items[0]?.name : undefined;
  const direct = detail && links ? directAccess(detail, links, area, portalId, fixture) : null;
  return {
    intro: detail ? summary(detail, area, local) : "",
    office: office ?? "",
    multipleOffices: (offices?.total ?? 0) > 1,
    url: direct?.url ?? "",
    fullyOnline: local && detail?.fullyOnline === true,
  };
}
