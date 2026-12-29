import type { configuredBus } from "@sva/bus/server";
import { cacheDefaults } from "@sva/portal-config/server";
import type { CacheEvent } from "./monitoring.server";
import { ReadCache } from "./read-cache.server";

type Bus = ReturnType<typeof configuredBus>;
const scopes = new WeakMap<object, ReadCache>();
export function concurrentReads(
  bus: Bus,
  scope: object,
  policy = cacheDefaults,
  observe: (event: CacheEvent) => void = () => {},
) {
  const store = scopes.get(scope) ?? new ReadCache(policy, observe);
  scopes.set(scope, store);
  function share<A extends unknown[], T>(
    method: keyof Bus,
    seconds: number,
    read: (...args: A) => Promise<T>,
  ) {
    return (...args: A) =>
      store.read(JSON.stringify([method, ...args]), policy.enabled ? seconds : 0, () =>
        read(...args),
      );
  }
  return {
    ...bus,
    // Free location queries bypass this wrapper. Only configured municipality names reach it.
    areas: policy.enabled ? share("areas", policy.areasSeconds, bus.areas) : bus.areas,
    applicationLinks: share("applicationLinks", policy.onlineSeconds, bus.applicationLinks),
    onlineDetails: share("onlineDetails", policy.onlineSeconds, bus.onlineDetails),
    initials: share("initials", policy.catalogSeconds, bus.initials),
    service: share("service", policy.servicesSeconds, bus.service),
    offices: share("offices", policy.responsibilitiesSeconds, bus.offices),
    people: share("people", policy.officesSeconds, bus.people),
    forms: share("forms", policy.formsSeconds, bus.forms),
    officeDirectory: share("officeDirectory", policy.officesSeconds, bus.officeDirectory),
    officeDetail: share("officeDetail", policy.officesSeconds, bus.officeDetail),
    categories: share("categories", policy.catalogSeconds, bus.categories),
    catalog: share("catalog", policy.catalogSeconds, bus.catalog),
  };
}
