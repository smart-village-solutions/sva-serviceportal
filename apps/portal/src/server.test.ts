import { expect, test, vi } from "vitest";
import server from "./server";

vi.mock("@tanstack/react-start/server-entry", () => ({
  createServerEntry: (entry: unknown) => entry,
  default: {
    async fetch() {
      const { getRouter } = await import("./router");
      const nonce = getRouter().options.ssr?.nonce;
      return new Response(nonce, {
        headers: { "Content-Type": "text/html", "X-Portal-Status": "404" },
      });
    },
  },
}));

test("Fehlerseiten verwenden dieselbe Nonce im Router und im CSP-Header", async () => {
  const request = new Request("http://localhost/de/", { headers: { host: "localhost" } });
  const response = await server.fetch(request);
  expect(response.status).toBe(404);
  const nonce = await response.text();
  expect(nonce).toMatch(/^[a-zA-Z0-9+/]{32}$/);
  expect(response.headers.get("Content-Security-Policy")).toContain(`'nonce-${nonce}'`);
  expect(response.headers.get("Cache-Control")).toBe("no-store");
});
