// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { Chat } from "./chat";
import { ListAccess } from "./list-access";
import { TopicPreview } from "./topic-grid";

const mocks = vi.hoisted(() => ({ topics: vi.fn(), access: vi.fn(), area: "1", chat: false }));
vi.mock("./research", () => ({
  availablePage: () => true,
  loadTopics: mocks.topics,
  loadAccess: mocks.access,
}));
vi.mock("./portal-context", () => ({
  usePortal: () => ({
    lang: "de",
    area: mocks.area,
    params: { area: mocks.area },
    result: { view: { areas: { [mocks.area]: "Ort" } } },
    t: (de: string) => de,
    view: { presentation: { neurabot: mocks.chat ? { name: "Theo", id: "demo" } : undefined } },
  }),
}));
vi.mock("@tanstack/react-router", () => ({
  Link: ({
    children,
    "aria-describedby": description,
    search: to,
  }: {
    children: ReactNode;
    "aria-describedby"?: string;
    search: { page: string; topic?: string };
  }) => (
    <a aria-describedby={description} href={`/${to.page}/${to.topic ?? ""}`}>
      {children}
    </a>
  ),
}));
let root: Root;
let host: HTMLDivElement;
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  mocks.area = "1";
  mocks.chat = false;
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});
const show = (node: ReactNode) =>
  act(async () => {
    root.render(node);
  });
test("Themenwechsel erhält korrekte Verweise, Beispiele und Gesamtzahl", async () => {
  const item = { id: "1", name: "Bauen", count: 1, examples: ["Haus", "Wohnung"] };
  mocks.topics.mockResolvedValue({
    privat: Array.from({ length: 7 }, (_, i) => ({
      ...item,
      id: String(i),
      name: i ? "Sonstiges" : "Bauen",
    })),
    unternehmen: [{ id: "8", name: "ABC", count: 3, examples: [] }],
  });
  await show(<TopicPreview />);
  expect(host.querySelectorAll("li")).toHaveLength(6);
  expect(host.textContent).toContain("Alle Lebenslagen (7)");
  expect(host.textContent).toContain("Haus · Wohnung");
  expect(host.querySelector("li a")?.getAttribute("aria-describedby")).toBe(
    "topic-info-0 topic-count-0",
  );
  await act(async () => host.querySelectorAll("button")[1]?.click());
  expect(host.textContent).toContain("3 Leistungen");
  expect(host.querySelector("li a")?.getAttribute("href")).toBe("/unternehmen/8");
  expect(host.querySelector("li a")?.getAttribute("aria-describedby")).toBe("topic-count-8");
  await act(async () => host.querySelector("button")?.click());
  expect(host.textContent).toContain("1 Leistung");
});
test("Verspätete Themen überschreiben den neuen Ort nicht", async () => {
  const pending = deferred();
  mocks.topics
    .mockReturnValueOnce(pending.promise)
    .mockRejectedValueOnce(Error("offline"))
    .mockResolvedValueOnce({ privat: [], unternehmen: [] });
  await show(<TopicPreview />);
  expect(host.querySelector("output")?.textContent).toContain("Themen werden geladen");
  mocks.area = "2";
  await show(<TopicPreview />);
  await act(async () => pending.resolve({ privat: [] }));
  expect(host.textContent).toContain("momentan nicht verfügbar");
  mocks.area = "3";
  await show(<TopicPreview />);
  expect(host.textContent).toContain("keine Themen");
});
test("Chat wird nur bei Aktivierung geladen und beim Schließen entfernt", async () => {
  await show(<Chat />);
  expect(host.childElementCount).toBe(0);
  mocks.chat = true;
  await show(<Chat />);
  const dialog = host.querySelector("dialog");
  if (!dialog) throw Error("Dialog fehlt");
  dialog.showModal = vi.fn();
  dialog.close = () => {
    dialog.dispatchEvent(new Event("close"));
  };
  expect(host.querySelector("iframe")).toBeNull();
  await act(async () => host.querySelector("button")?.click());
  expect(dialog.showModal).toHaveBeenCalledOnce();
  expect(dialog.querySelector("iframe")?.src).toBe(dialog.querySelector("a")?.href);
  expect(dialog.querySelector("iframe")?.getAttribute("referrerpolicy")).toBe("no-referrer");
  await act(async () => dialog.querySelector("button")?.click());
  expect(host.querySelector("iframe")).toBeNull();
});
test("Nur zwei sichtbare Treffer gleichzeitig ergänzen und ausstehende Anfragen abbrechen", async () => {
  const callbacks: ((visible: boolean) => void)[] = [];
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
        callbacks.push((visible) => callback([{ isIntersecting: visible }]));
      }
      observe() {}
      disconnect() {}
    },
  );
  const pending = deferred();
  mocks.access
    .mockReturnValueOnce(pending.promise)
    .mockReturnValueOnce(pending.promise)
    .mockRejectedValueOnce(Error("offline"));
  await show(
    ["1", "2", "3"].map((service) => (
      <div key={service}>
        <ListAccess
          topic
          area="1"
          service={service}
          name="Test"
          lang={service === "1" ? "de" : "en"}
        />
      </div>
    )),
  );
  expect(mocks.access).not.toHaveBeenCalled();
  for (const run of callbacks) run(true);
  expect(mocks.access).toHaveBeenCalledTimes(2);
  callbacks[2]?.(false);
  await act(async () =>
    pending.resolve({
      intro: "Kurztext",
      office: "Testamt",
      fullyOnline: true,
      url: "https://example.org",
    }),
  );
  expect(mocks.access).toHaveBeenCalledTimes(2);
  expect(host.textContent).toContain("Zuständig · Testamt");
  expect(host.textContent).toContain("Fully available online");
  expect(host.querySelector("a")?.rel).toBe("noopener noreferrer");
  await act(async () => callbacks[2]?.(true));
  expect(mocks.access).toHaveBeenCalledTimes(3);
  await show(null);
  expect(mocks.access.mock.calls[0]?.[0].signal.aborted).toBe(true);
});

function deferred() {
  let resolve: (value: unknown) => void = () => {};
  const promise = new Promise<unknown>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}
