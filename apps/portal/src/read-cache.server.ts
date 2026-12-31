import { deserialize, serialize } from "node:v8";
import { BusError } from "@sva/bus/transport.server";
import type { cacheDefaults } from "@sva/portal-config/server";
import type { CacheEvent } from "./monitoring.server";

type Entry = { data: Buffer; expires: number; retry: number; size: number; timer: NodeJS.Timeout };
type Policy = typeof cacheDefaults;
type Observe = (event: CacheEvent) => void;
function temporary(error: unknown): error is BusError {
  return (
    error instanceof BusError &&
    ["timeout", "transport", "upstream", "rate-limit"].includes(error.kind)
  );
}

export class ReadCache {
  private readonly entries = new Map<string, Entry>();
  private readonly pending = new Map<string, Promise<unknown>>();
  private bytes = 0;
  constructor(
    private readonly policy: Policy,
    private readonly observe: Observe,
  ) {}
  private remove(key: string) {
    const entry = this.entries.get(key);
    if (entry) {
      clearTimeout(entry.timer);
      this.bytes -= entry.size;
      this.entries.delete(key);
    }
  }
  private save(key: string, value: unknown, ttl: number) {
    this.remove(key);
    if (!ttl) return;
    const data = serialize(value);
    const size = data.length + Buffer.byteLength(key);
    const limit = this.policy.maxMiB * 1024 * 1024;
    if (size > limit) {
      this.observe("oversize");
      return;
    }
    while (this.bytes + size > limit || this.entries.size >= 2048) {
      const oldest = this.entries.keys().next().value;
      if (oldest === undefined) break;
      this.remove(oldest);
      this.observe("eviction");
    }
    const retention = ttl + Math.max(this.policy.revalidateSeconds, this.policy.ifErrorSeconds);
    const timer = setTimeout(ReadCache.expire, retention * 1000, new WeakRef(this), key).unref();
    this.entries.set(key, { data, size, timer, expires: Date.now() + ttl * 1000, retry: 0 });
    this.bytes += size;
  }
  private static expire(cache: WeakRef<ReadCache>, key: string) {
    cache.deref()?.remove(key);
  }
  private usable(key: string) {
    const entry = this.entries.get(key);
    if (!entry) return;
    const age = Date.now() - entry.expires;
    if (age >= 1000 * Math.max(this.policy.revalidateSeconds, this.policy.ifErrorSeconds)) {
      this.remove(key);
      return;
    }
    this.entries.delete(key);
    this.entries.set(key, entry);
    return entry;
  }
  private cached(entry: Entry, event: "hit" | "stale", avoided: boolean) {
    this.observe(event);
    if (avoided) this.observe("avoided");
    return deserialize(entry.data) as unknown;
  }
  private failure(key: string, entry: Entry | undefined, error: unknown) {
    if (!entry) throw error;
    this.observe("refresh_error");
    if (!temporary(error)) {
      this.remove(key);
      throw error;
    }
    const now = Date.now();
    if (now >= entry.expires + this.policy.ifErrorSeconds * 1000) throw error;
    entry.retry = now + 1000 * Math.max(1, error.retryAfterSeconds ?? 10);
    return this.cached(entry, "stale", false);
  }
  async read<T>(key: string, ttl: number, load: () => Promise<T>): Promise<T> {
    const entry = this.usable(key);
    const now = Date.now();
    if (entry && now < entry.expires) return this.cached(entry, "hit", true) as T;
    if (entry && now < entry.retry && now < entry.expires + this.policy.ifErrorSeconds * 1000)
      return this.cached(entry, "stale", true) as T;
    const pending = this.pending.get(key);
    const background = entry && now < entry.expires + this.policy.revalidateSeconds * 1000;
    if (pending) {
      if (background) return this.cached(entry, "stale", true) as T;
      this.observe("shared");
      this.observe("avoided");
      return structuredClone(await pending) as T;
    }
    this.observe(entry ? "refresh" : "miss");
    const request = load()
      .then(
        (value) => {
          this.save(key, value, ttl);
          return value;
        },
        (error) => this.failure(key, entry, error),
      )
      .finally(() => this.pending.delete(key));
    this.pending.set(key, request);
    if (background) {
      void request.catch(() => undefined);
      return this.cached(entry, "stale", false) as T;
    }
    return (await request) as T;
  }
}
