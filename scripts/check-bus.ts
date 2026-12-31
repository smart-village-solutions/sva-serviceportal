import { configuredBus } from "../packages/bus/src/config.server.ts";
import { BusError } from "../packages/bus/src/transport.server.ts";

const bus = configuredBus({ ...process.env, BUS_DATA_MODE: "live" });
const area = "10577",
  service = "101688305";
for (const [name, query] of Object.entries({
  areas: () => bus.areas("Rathenow"),
  catalog: () => bus.catalog(area, 0, 2),
  search: () => bus.search("Wohngeld", area),
  detail: () => bus.service(service, area),
  offices: () => bus.offices(service, area),
  forms: () => bus.forms("100036813", area),
})) {
  try {
    const response = await query();
    if ("items" in response && !response.items.length) throw new Error("Keine BUS-Treffer");
    console.log(name, "OK");
  } catch (e) {
    console.error(name, e instanceof BusError ? e.kind : "unexpected-result");
    process.exitCode = 1;
    break;
  }
}
