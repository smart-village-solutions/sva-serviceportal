import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { BusObserver } from "@sva/bus/transport.server";
import { actions } from "./usage";

const limits = [0.1, 0.25, 0.5, 1, 2.5, 5, 10, 30, Infinity];
class Duration {
  sum = 0;
  errors = 0;
  counts: number[];
  constructor(private readonly bounds = limits) {
    this.counts = bounds.map(() => 0);
  }
  record(seconds: number, error: boolean) {
    this.sum += seconds;
    if (error) this.errors++;
    this.counts = this.counts.map((n, i) => (seconds <= (this.bounds[i] ?? Infinity) ? n + 1 : n));
  }
  render(labels: string, name = "portal_request_duration_seconds") {
    return [
      ...this.counts.map(
        (n, i) =>
          `${name}_bucket{${labels},le="${Number.isFinite(this.bounds[i]) ? this.bounds[i] : "+Inf"}"} ${n}`,
      ),
      `${name}_count{${labels}} ${this.counts.at(-1)}`,
      `${name}_sum{${labels}} ${this.sum}`,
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
type Failure = NonNullable<Parameters<BusObserver>[2]>;

function outcome(status: number | null, failure?: Failure) {
  if (!failure) return status === 404 ? "not_found" : "success";
  if (failure.response.kind === "timeout") return "timeout";
  if (failure.response.kind === "transport") return "transport";
  if (failure.response.kind === "invalid-response") return "invalid_response";
  return "http_error";
}

function counters() {
  return {
    cache: new Map<CacheEvent, number>(),
    portal: new Duration(),
    bus: new Duration(),
    attempts: new Map([
      ['status="429",outcome="http_error"', 0],
      ['status="200",outcome="success"', 0],
    ]),
    pending: 0,
    retry: new Duration([1, 5, 10, 30, 60, 120, 300, Infinity]),
    usage: actions.map(() => 0),
  };
}

export class Metrics {
  private readonly portals = new Map<string, ReturnType<typeof counters>>();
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
  observeBus(id: string, log: (seconds: number, failure: Failure) => void): BusObserver {
    const item = this.get(id);
    const finish: BusObserver = (seconds, error, failure, status) => {
      item.pending--;
      item.bus.record(seconds, error);
      const key = `status="${status ?? "none"}",outcome="${outcome(status, failure)}"`;
      item.attempts.set(key, (item.attempts.get(key) ?? 0) + 1);
      const retry = failure?.response.retryAfterSeconds;
      if (retry !== undefined) item.retry.record(retry, false);
      if (failure) log(seconds, failure);
    };
    finish.start = () => {
      item.pending++;
    };
    return finish;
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
  render(dir = process.env.PORTAL_MONITOR_DIR, active: string[] = []) {
    for (const id of active) this.get(id);
    const attempts = ["# TYPE portal_bus_attempts_total counter"];
    const pending = ["# TYPE portal_bus_in_flight gauge"];
    const retry = ["# TYPE portal_bus_retry_after_seconds histogram"];
    const durations = ["# TYPE portal_request_duration_seconds histogram"];
    const errors = ["# TYPE portal_request_errors_total counter"];
    const counts = ["# TYPE portal_usage_total counter"];
    const cache = ["# TYPE portal_bus_cache_total counter"];
    for (const [id, item] of this.portals) {
      for (const [key, count] of item.attempts)
        attempts.push(`portal_bus_attempts_total{portal="${id}",${key}} ${count}`);
      pending.push(`portal_bus_in_flight{portal="${id}"} ${item.pending}`);
      retry.push(...item.retry.render(`portal="${id}"`, "portal_bus_retry_after_seconds"));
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
    return [
      ...attempts,
      ...pending,
      ...retry,
      ...durations,
      ...errors,
      ...cache,
      ...counts,
      ...references(dir),
      "",
    ].join("\n");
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
Reflect.set(globalThis, Symbol.for("portal.metrics"), (ids: string[]) =>
  metrics.render(undefined, ids),
);
