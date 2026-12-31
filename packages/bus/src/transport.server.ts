import type { z } from "zod";
import { fixtureResponse } from "./fixtures.ts";

type Kind =
  | "config"
  | "invalid-input"
  | "access"
  | "rate-limit"
  | "upstream"
  | "not-found"
  | "http"
  | "timeout"
  | "transport"
  | "invalid-response";
export class BusError extends Error {
  readonly kind: Kind;
  readonly retryAfterSeconds?: number;
  constructor(kind: Kind, retryAfterSeconds?: number) {
    super(kind);
    this.name = "BusError";
    this.kind = kind;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}
export type Transport = (url: URL, options: RequestInit) => Promise<Response>;
type FederalState = "BB" | "ST";
export type Config =
  { mode: "fixture" } | { mode: "live"; key: string; state?: FederalState; timeoutMs?: number };
function retry(header: string | null) {
  if (!header) return undefined;
  const s = /^\d+$/.test(header)
    ? Number(header)
    : Math.ceil((Date.parse(header) - Date.now()) / 1000);
  return Number.isFinite(s) ? Math.max(0, s) : undefined;
}
type Failure = {
  timestamp: string;
  request: { method: "GET"; operation: string; language: string; state: FederalState };
  response: { status: number | null; kind: Kind; retryAfterSeconds?: number };
};
export type BusObserver = {
  (seconds: number, error: boolean, failure: Failure | undefined, status: number | null): void;
  start?: () => void;
};
export function createRequest(config: Config, transport: Transport = fetch, observe?: BusObserver) {
  const live = config.mode === "live";
  const state = live ? (config.state ?? "BB") : "BB";
  const key = live ? config.key.trim() : "";
  const timeout = live ? (config.timeoutMs ?? 8000) : 8000;
  if ((live && !key) || !Number.isInteger(timeout) || timeout < 1 || timeout > 60000)
    throw new BusError("config");
  async function get<T>(
    path: string,
    params: Record<string, string | number>,
    schema: z.ZodType<T>,
    language: "de" | "en" = "de",
  ): Promise<T> {
    const url = new URL(`https://bus-api.smart-village.app/api/v1/${path}`);
    for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
    const signal = AbortSignal.timeout(timeout);
    const start = performance.now();
    let status: number | null = null;
    let failure: Failure | undefined;
    if (live) observe?.start?.();
    try {
      const res = live
        ? await transport(url, {
            method: "GET",
            signal,
            redirect: "error",
            cache: "no-store",
            headers: {
              "x-api-key": key,
              "x-federal-state": state,
              "Accept-Language": language,
              Accept: "application/json",
            },
          })
        : fixtureResponse(url, language);
      status = res.status;
      checkResponse(res, path);
      const result = schema.safeParse(await res.json());
      if (!result.success) throw new BusError("invalid-response");
      return result.data;
    } catch (err) {
      const problem = err instanceof BusError ? err : transportError(err, signal);
      if (problem.kind !== "not-found")
        failure = {
          timestamp: new Date().toISOString(),
          request: {
            method: "GET",
            operation: path.replace(/\/\d+$/, "/{id}"),
            language,
            state,
          },
          response: { status, kind: problem.kind, retryAfterSeconds: problem.retryAfterSeconds },
        };
      throw problem;
    } finally {
      if (live) observe?.((performance.now() - start) / 1000, !!failure, failure, status);
    }
  }
  return get;
}
function checkResponse(res: Response, path: string) {
  if (res.status === 404 && path.startsWith("pstExtended/")) throw new BusError("not-found");

  if (!res.ok) {
    if (res.status === 401 || res.status === 403) throw new BusError("access");
    if (res.status === 429) throw new BusError("rate-limit", retry(res.headers.get("retry-after")));
    throw new BusError(res.status >= 500 ? "upstream" : "http");
  }
}
function transportError(err: unknown, signal: AbortSignal): BusError {
  if (signal.aborted || (err instanceof Error && err.name === "TimeoutError"))
    return new BusError("timeout");
  return new BusError(err instanceof SyntaxError ? "invalid-response" : "transport");
}
