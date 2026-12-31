// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Params } from "./search-params";
import { Statistics } from "./statistics";

const endpoint = "https://analytics.example/measure";
const http = vi.fn<typeof fetch>();
let params: Params;
let root: Root;
vi.mock("./page-result", () => ({
  usePageResult: () => ({
    params,
    lang: "de",
    result: { type: "page", area: "42" },
    view: { analytics: { siteId: 12, endpoint } },
  }),
}));
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("fetch", http.mockResolvedValue(new Response()));
  root = createRoot(document.createElement("div"));
});
afterEach(() => {
  act(() => root.unmount());
  vi.unstubAllGlobals();
  http.mockReset();
});
async function visit(next: Params) {
  params = next;
  await act(async () => root.render(<Statistics />));
}
test("Kontoseiten bleiben von Matomo ausgenommen", async () => {
  await visit({ page: "konto", area: "42" });
  expect(http.mock.calls.map(([url]) => url)).toEqual(["/_usage"]);
});
test("Do Not Track unterbindet beide Statistikwege", async () => {
  vi.stubGlobal("navigator", { doNotTrack: "1" });
  await visit({ page: "hilfe" });
  expect(http).not.toHaveBeenCalled();
});
test("Nur die Seitenart wird ohne Ortsbezug, Suchbegriff oder Kennungen übertragen", async () => {
  await visit({ service: "123", area: "42", ref: "intern" });
  await visit({ office: "99", page: "behoerden" });
  await visit({});
  const calls = http.mock.calls.filter(([url]) => url === endpoint);
  expect(calls.map(([, init]) => init?.body)).toEqual(
    ["leistung", "behoerde", "start"].map(
      (page) =>
        new URLSearchParams({
          idsite: "12",
          rec: "1",
          action_name: page,
          url: `${location.origin}/de/${page}/`,
          send_image: "0",
        }),
    ),
  );
  for (const [, init] of calls)
    expect(init).toMatchObject({
      credentials: "omit",
      referrerPolicy: "no-referrer",
      redirect: "error",
    });
});
test("Klicks werden genau einmal und ohne Linkziel gezählt", async () => {
  await visit({ page: "hilfe" });
  http.mockClear();
  const container = document.createElement("div");
  container.innerHTML =
    '<div class="service-actions"><a href="#a">A</a></div><div data-forms><a href="#b">B</a></div><a data-feedback href="#c">C</a><a href="#d">D</a>';
  document.body.append(container);
  const click = () => {
    for (const link of container.querySelectorAll("a"))
      link.dispatchEvent(new Event("click", { bubbles: true }));
  };
  click();
  await act(async () => root.render(null));
  click();
  container.remove();
  expect(
    http.mock.calls.map(([, init]) => new Headers(init?.headers).get("X-Portal-Action")),
  ).toEqual(["online_click", "form_click", "feedback_open"]);
});
