// @vitest-environment jsdom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { Contents } from "./detail-guide";
import { ChooseOfficeLocation, LocationDialog } from "./location-dialog";
import { PrintService } from "./print";
import { Search } from "./service-search";

const navigate = vi.fn();
const initials = vi.fn();
const page = {
  area: "2",
  lang: "de",
  params: { area: "2" },
  t: (de: string) => de,
  view: {
    defaultAreaId: "1",
    areas: { "1": "Kreis", "2": "West" },
    presentation: { region: { de: "Havelland" } },
    localized: { name: { de: "Portal" } },
  },
  result: { type: "detail", related: [] },
};
vi.mock("./portal-context", () => ({ usePortal: () => page }));
vi.mock("./page-result", () => ({ usePageResult: () => page }));
vi.mock("./account", () => ({ Remember: () => null }));
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => navigate }));
vi.mock("./research", () => ({
  findInitials: (args: unknown) => initials(args),
  recall: () => "",
  remember: (text: string) => `ref-${text}`,
}));
let root: Root;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
    configurable: true,
    value: vi.fn(),
  });
  root = createRoot(document.body.appendChild(document.createElement("div")));
  vi.useFakeTimers();
});
afterEach(() => {
  act(() => root.unmount());
  document.body.replaceChildren();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  navigate.mockReset();
  initials.mockReset();
});
function get<T extends HTMLElement = HTMLElement>(selector: string) {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(selector);
  return element;
}
async function typeText(text: string) {
  const input = get<HTMLInputElement>("#anliegen");
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, text);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await act(async () => {
    await vi.advanceTimersByTimeAsync(301);
  });
}
function press(key: string) {
  act(() => {
    get("#anliegen").dispatchEvent(
      new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
    );
  });
}
function mouseDown(selector: string) {
  return get(selector).dispatchEvent(
    new MouseEvent("mousedown", { bubbles: true, cancelable: true }),
  );
}
test("Vorschläge filtern, mit Pfeiltasten umlaufen und erst nach Bestätigung suchen", async () => {
  initials.mockResolvedValue(["Wasser", "Wohngeld", "Wohnsitz"]);
  act(() => root.render(<Search />));
  const input = get<HTMLInputElement>("#anliegen");
  act(() => input.focus());
  await typeText("Wo");
  press("ArrowDown");
  expect(initials).not.toHaveBeenCalled();
  await typeText("wohn");
  expect(document.querySelectorAll("[role=option]")).toHaveLength(2);
  press("ArrowUp");
  expect(get("[aria-selected=true]").textContent).toBe("Wohnsitz");
  press("ArrowDown");
  expect(input.getAttribute("aria-activedescendant")).toBe("service-option-0");
  press("Enter");
  expect(input.value).toBe("Wohngeld");
  expect(navigate).not.toHaveBeenCalled();
  act(() => get("button[type=submit]").click());
  expect(navigate).toHaveBeenCalledWith({
    search: { area: "2", page: "suche", ref: "ref-Wohngeld" },
  });
});
test("Liste begrenzen, schließen und per Maus auswählen", async () => {
  initials.mockResolvedValue(Array.from({ length: 8 }, (_, i) => `Wohnung ${i}`));
  act(() => root.render(<Search />));
  await typeText("Woh");
  expect(document.querySelectorAll("[role=option]")).toHaveLength(6);
  expect(mouseDown("button[type=submit]")).toBe(false);
  press("Escape");
  expect(get("[role=listbox]").hidden).toBe(true);
  expect(mouseDown("button[type=submit]")).toBe(true);
  press("ArrowDown");
  await typeText("Wohn");
  expect(initials).toHaveBeenCalledTimes(1);
  expect(mouseDown("#service-option-2")).toBe(false);
  act(() => get("#service-option-2").click());
  expect(get<HTMLInputElement>("input").value).toBe("Wohnung 2");
  expect(get("[role=listbox]").hidden).toBe(true);
});
test("Verspätete Vorschläge nach Buchstabenwechsel ignorieren", async () => {
  let finish: ((titles: string[]) => void) | undefined;
  const pending = new Promise<string[]>((resolve) => {
    finish = resolve;
  });
  initials.mockReturnValueOnce(pending).mockRejectedValueOnce(new Error("offline"));
  act(() => root.render(<Search />));
  await typeText("Woh");
  await typeText("Aus");
  expect(initials.mock.calls[0]?.[0].signal.aborted).toBe(true);
  await act(async () => finish?.(["Wohngeld"]));
  expect(get("[role=listbox]").hidden).toBe(true);
});
test.each([
  [".place", ""],
  ["[aria-controls=location-dialog]", "stelle"],
])("Ortswechsel über %s erhält das passende Sprungziel", (selector, hash) => {
  act(() =>
    root.render(
      <>
        <ChooseOfficeLocation />
        <LocationDialog />
      </>,
    ),
  );
  const dialog = get<HTMLDialogElement>("dialog");
  dialog.showModal = vi.fn();
  dialog.close = vi.fn();
  act(() => get(selector).click());
  expect(document.activeElement).toBe(get("#town"));
  act(() => get(".town-options button").click());
  expect(navigate).toHaveBeenCalledWith({ search: expect.objectContaining({ area: "1" }), hash });
});
test("Inhalt folgt der Scrollposition, setzt Fokus und klappt bei Auswahl ein", () => {
  const disconnect = vi.fn();
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe = vi.fn();
      disconnect = disconnect;
    },
  );
  vi.spyOn(document.documentElement, "scrollHeight", "get").mockReturnValue(3000);
  act(() =>
    root.render(
      <>
        <Contents
          sections={[{ lang: "de", key: "Kosten", title: "Kosten", anchor: "kosten" }]}
          relatedFirst={false}
          hasForms
          hasOffices
        />
        <h2 id="stelle" tabIndex={-1}>
          Kontakt
        </h2>
        <h2 id="kosten" tabIndex={-1}>
          Kosten
        </h2>
        <PrintService />
      </>,
    ),
  );
  vi.spyOn(get("#kosten"), "getBoundingClientRect").mockReturnValue(new DOMRect(0, 2000));
  window.dispatchEvent(new Event("resize"));
  expect(get("[aria-current]").getAttribute("href")).toBe("#stelle");
  vi.stubGlobal("scrollY", 3000);
  window.dispatchEvent(new Event("scroll"));
  expect(get("[aria-current]").getAttribute("href")).toBe("#kosten");
  const toggle = get(".contents-toggle");
  act(() => toggle.click());
  expect(toggle.getAttribute("aria-expanded")).toBe("true");
  act(() => get('a[href="#kosten"]').click());
  expect(document.activeElement).toBe(get("#kosten"));
  expect(toggle.getAttribute("aria-expanded")).toBe("false");
  expect(disconnect).toHaveBeenCalled();
  vi.stubGlobal("print", vi.fn());
  get(".service-share button").click();
  expect(window.print).toHaveBeenCalledOnce();
  expect(get(".print-region").textContent).toContain("Ort: West");
});
