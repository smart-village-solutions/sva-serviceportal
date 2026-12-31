import { createBus } from "./client.server.ts";
import { BusError, type BusObserver } from "./transport.server.ts";

export function configuredBus(env: NodeJS.ProcessEnv, observe?: BusObserver) {
  const mode = env.BUS_DATA_MODE ?? "fixture";
  if (mode === "fixture") return createBus({ mode });
  if (mode !== "live") throw new BusError("config");
  const state = env.BUS_FEDERAL_STATE ?? "BB";
  if (state !== "BB" && state !== "ST") throw new BusError("config");
  return createBus({ mode, state, key: env.BUS_BB_CONNECTOR_API_KEY ?? "" }, fetch, observe);
}
