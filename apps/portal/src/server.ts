import handler, { createServerEntry } from "@tanstack/react-start/server-entry";
import { discoveryFile } from "./discovery.server";
import { entry } from "./entry.server";
import { login } from "./login.server";
import { metrics } from "./monitoring.server";
import { mapResponse } from "./office-map.server";
import { renderWithPolicy } from "./policy.server";
import { portalContext, resolvePortal, withRegistry } from "./registry.server";

function reject(status: 421 | 503) {
  return new Response(
    status === 421 ? "Unbekannte Domain." : "Das Portal ist vorübergehend nicht verfügbar.",
    {
      status,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    },
  );
}
export default createServerEntry({
  fetch(request, options) {
    return withRegistry(
      async () => {
        const host = request.headers.get("host");
        const portal = resolvePortal(host);
        if (!portal || !host) return reject(421);
        const id = portal.view.portalId;
        const path = new URL(request.url).pathname;
        if (path.startsWith("/auth/")) return login(request, id, host, portal.view.areas);
        if (path === "/einstieg") return entry(request, portal.view);
        if (path === "/_usage") return metrics.usage(id, request);
        return metrics.request(id, async () => {
          if (path.startsWith("/portal-assets/")) {
            const image = portal.media(path);
            return imageResponse(image);
          }
          if (path.startsWith("/office-map/"))
            return portal.view.geography.service === "mapstick" &&
              process.env.PORTAL_OFFICE_MAPS !== "off"
              ? mapResponse(request, portal.view)
              : new Response(null, { status: 404 });
          if (["/robots.txt", "/llms.txt", "/sitemap.xml"].includes(path))
            return discoveryFile(path, portalContext(portal, host));
          const response = await renderWithPolicy(portalContext(portal, host).view, () =>
            handler.fetch(request, options),
          );
          return finish(response);
        });
      },
      () => Promise.resolve(reject(503)),
    );
  },
});

function finish(response: Response) {
  const status = Number(response.headers.get("X-Portal-Status"));
  if (!status) {
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }
  const headers = new Headers(response.headers);
  headers.set("Cache-Control", "private, no-store");
  headers.delete("X-Portal-Status");
  if (status !== 200) {
    headers.set("X-Robots-Tag", "noindex");
    headers.set("Cache-Control", "no-store");
  }
  return new Response(response.body, {
    headers,
    status: response.status === 200 ? status : response.status,
  });
}

function imageResponse(image?: Uint8Array | null) {
  return image
    ? new Response(new Uint8Array(image), {
        headers: {
          "Content-Type": "image/png",
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "private, no-store",
        },
      })
    : new Response(null, { status: 404 });
}
