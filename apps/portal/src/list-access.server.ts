import { applications, type configuredBus } from "@sva/bus/server";
import { blockedTargets } from "./blocked-targets.server";
import { resolveTargets } from "./service-context.server";

type Bus = Pick<ReturnType<typeof configuredBus>, "service" | "applicationLinks">;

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
