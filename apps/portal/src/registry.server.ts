import { formView, officeView } from "@sva/bus/detail";
import { collectPages } from "@sva/bus/pages";
import { configuredBus } from "@sva/bus/server";
import { busLink } from "@sva/bus/service-targets";
import { BusError } from "@sva/bus/transport.server";

import { createRuntime } from "@sva/portal-config/state";
import { getRequestHeader } from "@tanstack/react-start/server";
import { blockedTargets } from "./blocked-targets.server";
import { concurrentReads } from "./concurrent-reads.server";
import { loginView } from "./login.server";
import { metrics } from "./monitoring.server";
import { registerMap } from "./office-map.server";
import {
  contextFor,
  localized,
  onlineInfo,
  resolveTargets,
  visiblePeople,
} from "./service-context.server";

export const { resolve: resolvePortal, run: withRegistry } = createRuntime(
  process.env.PORTAL_STATE_DIR,
  process.env.PORTAL_CONFIG_DIR,
);
export function requestPortal() {
  const portal = resolvePortal?.(getRequestHeader("host"));
  if (!portal) throw new Error("Portal nicht verfügbar");
  return portalContext(portal, getRequestHeader("host") ?? "");
}
type Portal = NonNullable<ReturnType<NonNullable<typeof resolvePortal>>>;
function enabledAnalytics({ view, keyName }: Portal) {
  return view.analytics &&
    process.env[keyName.replace("PORTAL_BUS_KEY_", "PORTAL_MATOMO_")] ===
      `${view.analytics.endpoint}#${view.analytics.siteId}`
    ? view.analytics
    : null;
}
export function portalContext(portal: Portal, host: string) {
  const { view, keyName, primaryDomain, discovery } = portal;
  const local =
    ["127.0.0.1", "localhost"].includes(primaryDomain) || primaryDomain.endsWith(".localhost");
  const origin = local ? `http://${host}` : `https://${primaryDomain}`;
  const fixture =
    (process.env.BUS_DATA_MODE ?? "fixture") === "fixture" ||
    process.env.PORTAL_TEST_PREVIEW === "1";
  return {
    view: {
      ...view,
      ...loginView(view.portalId, host),
      analytics: enabledAnalytics(portal),
    },
    fixture,
    origin,
    discovery,
    indexable:
      process.env.PORTAL_STAGE !== "test" && !fixture && !local && discovery.index === true,
    connect(mode?: "area-search") {
      const bus = configuredBus(
        {
          BUS_DATA_MODE: process.env.BUS_DATA_MODE,
          BUS_FEDERAL_STATE: process.env[keyName.replace("PORTAL_BUS_KEY_", "PORTAL_BUS_STATE_")],
          BUS_BB_CONNECTOR_API_KEY:
            process.env[keyName] ??
            (process.env.PORTAL_CONFIG_DIR === undefined &&
            process.env.PORTAL_STATE_DIR === undefined
              ? process.env.BUS_BB_CONNECTOR_API_KEY
              : undefined),
        },
        metrics.observeBus(view.portalId, (duration, failure) => {
          console.error(
            JSON.stringify({
              event: "bus.request.failed",
              portal: view.portalId,
              requestId: crypto.randomUUID(),
              durationMs: Math.round(duration * 1000),
              ...failure,
            }),
          );
        }),
      );
      if (mode === "area-search") return bus;
      return concurrentReads(bus, view, portal.busCache, (event) =>
        metrics.cache(view.portalId, event),
      );
    },
  };
}

function emergencyFilter() {
  return blockedTargets(requestPortal().view.portalId);
}
export async function readService(
  bus: ReturnType<typeof configuredBus>,
  id: string,
  area: string,
  local: boolean,
  fixture: boolean,
  hierarchy: string[],
  english = false,
) {
  const detail = await bus.service(id, area);
  const blocked = emergencyFilter();
  const [officePart, formPart, { links, online, translation }] = await Promise.all([
    readOffices(bus, id, area, local, hierarchy.at(-1) ?? "", fixture, blocked),
    readForms(bus, id, area, local, fixture, blocked),
    contextFor(bus, detail, area, local, english),
  ]);

  const targets = resolveTargets(local ? (detail.onlineServices ?? []) : [], links, blocked);
  const projected = localized(
    { ...detail, onlineServices: targets.chosen },
    translation,
    area,
    local,
    fixture,
    hierarchy,
  );
  let linkBlocked = targets.linkBlocked;
  for (const section of [{ references: projected.introReferences }, ...projected.sections]) {
    for (const ref of section.references)
      if (blocked(ref.url)) {
        ref.url = "";
        linkBlocked = true;
      }
  }
  // Die Quell-IDs dienen nur dem serverseitigen Abgleich.
  const service = {
    ...projected,
    linkBlocked,
    unavailableLink: targets.unresolved,
    actions: projected.actions.map(({ name, url, sourceIds }, position) => ({
      info: onlineInfo(online, sourceIds),
      name,
      url,
      key: `provider-${position}`,
    })),
  };

  return { ...service, officePart, formPart };
}
type Bus = ReturnType<typeof configuredBus>;
export function missingService(error: unknown) {
  return error instanceof BusError && error.kind === "not-found";
}
export function waitTime(e: unknown) {
  return e instanceof BusError && e.kind === "rate-limit"
    ? Math.max(1, e.retryAfterSeconds ?? 30)
    : 0;
}
async function helpFor(
  bus: Bus,
  name: string,
  area: string,
  fixture: boolean,
  blocked: ReturnType<typeof emergencyFilter>,
) {
  const query = name.replace(/^(?:Gemeinde|Stadt|Amt) +/, "");
  const results = await collectPages((offset) => bus.areas(query, offset, 500));
  const contact = results.find((x) => x.id === area)?.administrativeAddress;
  if (!contact?.address.trim()) return null;
  const site = busLink(contact.website);
  if (blocked(site)) return { address: contact.address, website: "", linkBlocked: true };
  return {
    address: contact.address,
    linkBlocked: false,
    website: site && fixture ? "/beispiel.html?art=hilfe" : site,
  };
}
function officeMapId(
  host: string,
  fixture: boolean,
  source: Parameters<typeof registerMap>[0] | null,
) {
  const mapView = resolvePortal?.(host)?.view;
  return source &&
    !fixture &&
    process.env.PORTAL_OFFICE_MAPS !== "off" &&
    mapView?.geography.service === "mapstick"
    ? registerMap(source, host, mapView)
    : "";
}
function filterOfficeLinks(
  office: ReturnType<typeof officeView>,
  blocked: ReturnType<typeof emergencyFilter>,
) {
  let linkBlocked = false;
  function filter(value: string) {
    if (!blocked(value)) return value;
    linkBlocked = true;
    return "";
  }
  office.appointment = filter(office.appointment);
  for (const c of office.contacts) c.url = filter(c.url);
  for (const a of office.addresses) a.directionsUrl = filter(a.directionsUrl);
  return linkBlocked;
}
export function withOfficeMap(
  office: ReturnType<typeof officeView>,
  host: string,
  point: { lat: number; lon: number } | undefined,
  fixture: boolean,
  blocked = emergencyFilter(),
) {
  const linkBlocked = filterOfficeLinks(office, blocked);
  const address = office.addressArea
    ? office.addresses.find((a) => a.visitAddress)?.visitAddress
    : null;
  const mapId = officeMapId(host, fixture, point ?? (address?.postcode ? address : null));
  const mapTarget = point && address ? `${point.lat},${point.lon}` : "";
  return {
    ...office,
    linkBlocked,
    mapId,
    mapTarget,
    point,
    people: [] as { name: string; contacts: typeof office.contacts }[],
  };
}

export async function readOffices(
  bus: Bus,
  id: string,
  area: string,
  local: boolean,
  name: string,
  fixture: boolean,
  blocked = emergencyFilter(),
) {
  try {
    const host = getRequestHeader("host") ?? "";
    const portal = resolvePortal?.(host);
    const [rows, people] = local
      ? await Promise.all([
          collectPages((offset) => bus.offices(id, area, offset, 50), 50),
          visiblePeople(bus, id, area).catch(() => []),
        ])
      : [[], []];
    const offices = rows.map((row) =>
      withOfficeMap(
        officeView(row),
        host,
        fixture ? undefined : portal?.officeCoordinate(row.id),
        fixture,
        blocked,
      ),
    );
    for (const office of offices) {
      office.people = people
        .filter((p) => p.organisationalUnits.some((unit) => unit.id === office.id))
        .map((p) => {
          const name = [p.title, p.firstName, p.lastName, p.nameAddition].filter(Boolean).join(" ");
          const contacts = officeView({
            id: p.id,
            name,
            communications: p.communication,
          }).contacts.filter((c) => !blocked(c.url));
          return { name, contacts };
        });
    }
    if (local && !offices.length) {
      try {
        return {
          offices,
          help: await helpFor(bus, name, area, fixture, blocked),
          failure: "",
          wait: 0,
        };
      } catch (e) {
        return { offices, help: null, failure: "help", wait: waitTime(e) };
      }
    }
    return { offices, help: null, failure: "", wait: 0 };
  } catch (e) {
    return { offices: [], help: null, failure: "office", wait: waitTime(e) };
  }
}
export async function readForms(
  bus: Bus,
  id: string,
  area: string,
  local: boolean,
  fixture: boolean,
  blocked = emergencyFilter(),
) {
  try {
    let linkBlocked = false;
    const forms = local
      ? (await collectPages((offset) => bus.forms(id, area, offset, 50), 50)).map((row) => {
          const links = (row.links ?? []).filter((link) => !blocked(busLink(link.url)));
          if (links.length !== (row.links ?? []).length) linkBlocked = true;
          return formView({ ...row, links }, fixture);
        })
      : [];
    return { forms, linkBlocked, failure: false, wait: 0 };
  } catch (e) {
    return { forms: [], linkBlocked: false, failure: true, wait: waitTime(e) };
  }
}
