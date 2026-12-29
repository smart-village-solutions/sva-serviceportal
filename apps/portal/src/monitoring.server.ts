import { readFileSync } from "node:fs";
import { join } from "node:path";
import { actions } from "./usage";

const limits = [0.1, 0.25, 0.5, 1, 2.5, 5, 10, 30, Infinity];
class Duration {
  sum = 0;
  errors = 0;
  counts = limits.map(() => 0);
  record(seconds: number, error: boolean) {
    this.sum += seconds;
    if (error) this.errors++;
    this.counts = this.counts.map((n, i) => (seconds <= (limits[i] ?? Infinity) ? n + 1 : n));
  }
  render(labels: string) {
    return [
      ...this.counts.map(
        (n, i) =>
          `portal_request_duration_seconds_bucket{${labels},le="${Number.isFinite(limits[i]) ? limits[i] : "+Inf"}"} ${n}`,
      ),
      `portal_request_duration_seconds_count{${labels}} ${this.counts.at(-1)}`,
      `portal_request_duration_seconds_sum{${labels}} ${this.sum}`,
    ];
  }
}
const cacheEvents = [
  "hit",
  "miss",
  "shared",
  "refresh",
  "refresh_error",
  "stale",
  "avoided",
  "eviction",
  "oversize",
] as const;
export type CacheEvent = (typeof cacheEvents)[number];
function counters() {
  return {
    cache: new Map<CacheEvent, number>(),
    portal: new Duration(),
    bus: new Duration(),
    usage: actions.map(() => 0),
  };
}

export class Metrics {
  private portals = new Map<string, ReturnType<typeof counters>>();
  private get(id: string) {
    let item = this.portals.get(id);
    if (!item) {
      item = counters();
      this.portals.set(id, item);
    }
    return item;
  }
  cache(id: string, event: CacheEvent) {
    const values = this.get(id).cache;
    values.set(event, (values.get(event) ?? 0) + 1);
  }
  measure(id: string, component: "bus" | "portal", seconds: number, error: boolean) {
    this.get(id)[component].record(seconds, error);
  }
  async request(id: string, handler: () => Promise<Response>) {
    const start = performance.now();
    let failed = true;
    try {
      const response = await handler();
      failed = response.status >= 500;
      return response;
    } finally {
      this.measure(id, "portal", (performance.now() - start) / 1000, failed);
    }
  }
  usage(id: string, request: Request) {
    const allowed: readonly string[] = actions;
    const index = allowed.indexOf(request.headers.get("x-portal-action") ?? "");
    const valid =
      request.method === "POST" &&
      index >= 0 &&
      request.headers.get("sec-fetch-site") === "same-origin" &&
      (!request.body || request.headers.get("content-length") === "0") &&
      !new URL(request.url).search;
    if (valid && request.headers.get("dnt") !== "1") {
      const row = this.get(id).usage;
      row[index] = (row[index] ?? 0) + 1;
    }
    return new Response(null, {
      status: valid ? 204 : 400,
      headers: { "Cache-Control": "no-store" },
    });
  }
  render(dir = process.env.PORTAL_MONITOR_DIR) {
    const durations = ["# TYPE portal_request_duration_seconds histogram"];
    const errors = ["# TYPE portal_request_errors_total counter"];
    const counts = ["# TYPE portal_usage_total counter"];
    const cache = ["# TYPE portal_bus_cache_total counter"];
    for (const [id, item] of this.portals) {
      for (const event of cacheEvents)
        cache.push(
          `portal_bus_cache_total{portal="${id}",event="${event}"} ${item.cache.get(event) ?? 0}`,
        );
      for (const component of ["portal", "bus"] as const) {
        const labels = `portal="${id}",component="${component}"`;
        durations.push(...item[component].render(labels));
        errors.push(`portal_request_errors_total{${labels}} ${item[component].errors}`);
      }
      for (const [i, action] of actions.entries()) {
        counts.push(`portal_usage_total{portal="${id}",action="${action}"} ${item.usage[i]}`);
      }
    }
    return [...durations, ...errors, ...cache, ...counts, ...references(dir), ""].join("\n");
  }
}

function references(dir?: string) {
  let timestamp = 0,
    changed = 0,
    failed = 0;
  if (dir) {
    try {
      const row = JSON.parse(readFileSync(join(dir, "reference-status.json"), "utf8"));
      const valid = [row.timestamp, row.changed, row.failed, row.total].every(
        (x) => Number.isSafeInteger(x) && x >= 0,
      );
      if (
        valid &&
        row.timestamp <= Date.now() / 1000 &&
        row.total > 0 &&
        row.changed + row.failed <= row.total
      ) {
        ({ timestamp, changed, failed } = row);
      }
    } catch {
      /* Nicht lesbar gilt als fehlend. */
    }
  }
  return Object.entries({ timestamp_seconds: timestamp, changed, failed }).flatMap(
    ([name, value]) => [
      `# TYPE portal_reference_${name} gauge`,
      `portal_reference_${name}{portal="havelland"} ${value}`,
    ],
  );
}
export const metrics = new Metrics();
Reflect.set(globalThis, Symbol.for("portal.metrics"), () => metrics.render());
