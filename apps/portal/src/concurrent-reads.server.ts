import type { configuredBus } from "@sva/bus/server";

type Bus = ReturnType<typeof configuredBus>;

// Immutable registry views separate portals and configuration versions.
// Only requests still in progress can be shared. No search terms or completed responses.
const scopes = new WeakMap<object, Map<string, Promise<unknown>>>();
export function concurrentReads(bus: Bus, scope: object) {
  const running = scopes.get(scope) ?? new Map<string, Promise<unknown>>();
  scopes.set(scope, running);
  function share<A extends unknown[], T>(method: string, read: (...args: A) => Promise<T>) {
    return async (...args: A) => {
      const key = JSON.stringify([method, ...args]);
      const pending = running.get(key) as Promise<T> | undefined;
      if (pending) return structuredClone(await pending);
      const request = read(...args);
      running.set(key, request);
      try {
        return await request;
      } finally {
        running.delete(key);
      }
    };
  }
  return {
    ...bus,
    applicationLinks: share("links", bus.applicationLinks),
    onlineDetails: share("online", bus.onlineDetails),
    initials: share("initials", bus.initials),
    service: share("service", bus.service),
    offices: share("offices", bus.offices),
    forms: share("forms", bus.forms),
    officeDirectory: share("directory", bus.officeDirectory),
    officeDetail: share("office", bus.officeDetail),
    categories: share("categories", bus.categories),
    catalog: share("catalog", bus.catalog),
  };
}
