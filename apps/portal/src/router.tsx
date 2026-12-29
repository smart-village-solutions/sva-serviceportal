import { createRouter } from "@tanstack/react-router";
import { rewrite } from "./public-path";
import { routeTree } from "./routeTree.gen";
export function getRouter() {
  return createRouter({
    routeTree,
    rewrite,
    parseSearch: (raw) => Object.fromEntries(new URLSearchParams(raw)),
    stringifySearch: (values) => {
      const params = new URLSearchParams();
      for (const [key, value] of Object.entries(values))
        if (typeof value === "string" && value) params.set(key, value);
      return params.size ? `?${params.toString()}` : "";
    },
    scrollRestoration: true,
  });
}
declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
