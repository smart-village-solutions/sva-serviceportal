import { AsyncLocalStorage } from "node:async_hooks";
import { randomBytes } from "node:crypto";
import type { portalContext } from "./registry.server";

export const documentNonce = new AsyncLocalStorage<string>();

export async function renderWithPolicy(
  view: ReturnType<typeof portalContext>["view"],
  render: () => Promise<Response> | Response,
) {
  const nonce = randomBytes(24).toString("base64");
  const response = await documentNonce.run(nonce, render);
  if (!response.headers.get("content-type")?.startsWith("text/html")) return response;
  const analytics = view.analytics ? ` ${new URL(view.analytics.endpoint).origin}` : "";
  const frame = view.presentation.neurabot
    ? "https://prod-chat-app.neurabot.neuraflow.de"
    : "'none'";
  const issuer =
    view.login !== undefined && process.env.PORTAL_OIDC_ISSUER
      ? ` ${new URL(process.env.PORTAL_OIDC_ISSUER).origin}`
      : "";
  response.headers.set(
    "Content-Security-Policy",
    [
      "default-src 'none'",
      "base-uri 'none'",
      "frame-ancestors 'none'",
      "object-src 'none'",
      `form-action 'self'${issuer}`,
      `script-src 'self' 'nonce-${nonce}'`,
      `style-src 'self' 'nonce-${nonce}'`,
      "img-src 'self' data:",
      "font-src 'self'",
      "worker-src 'self'",
      `connect-src 'self'${analytics}`,
      `frame-src ${frame}`,
    ].join("; "),
  );
  return response;
}
