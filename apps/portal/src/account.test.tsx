// @vitest-environment jsdom
import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { AccountNotice, AccountPage, Benefits, Remember } from "./account";
import { HeaderTools } from "./header-tools";
import { PersonalProvider } from "./personal";
import type { Profile } from "./preferences";

const service = { kind: "service", id: "4", name: "Wohngeld" } as const;
const office = { kind: "office", id: "5", name: "Amt", area: "3" } as const;
const context = () => ({
  view: {
    login: "Testzugang" as string | undefined,
    profileName: "Mein Portal" as string | undefined,
    registration: true,
    defaultAreaId: "1",
    areas: { "1": "Kreis", "2": "West", "3": "Ost" },
    presentation: { languages: ["de", "en"], features: { theme: true, offices: true } },
  },
  displayDialog: { current: null as HTMLDialogElement | null },
  area: "2",
  lang: "de",
  params: { page: "konto" },
  t: (de: string) => de,
});
let portal: ReturnType<typeof context>;
vi.mock("./portal-context", () => ({
  usePortal: () => ({ ...portal, result: { view: portal.view } }),
}));
vi.mock("./place-selector", () => ({
  orderedAreas: () => Object.entries(portal.view.areas),
}));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: ReactNode }) => <a href="/">{children}</a>,
}));
const http = vi.fn<typeof fetch>();
const replace = vi.fn(),
  reload = vi.fn(),
  broadcast = vi.fn();
let root: Root, host: HTMLDivElement, profile: Profile;
let receive: () => void;
function response() {
  return Response.json({ profile, version: "v1", binding: "fixture", remaining: 30000 });
}
beforeEach(() => {
  portal = context();
  profile = { items: [] };
  vi.useFakeTimers();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("location", {
    href: "https://portal.example/de/",
    pathname: "/de/",
    search: "",
    hash: "",
    replace,
    reload,
  });
  vi.stubGlobal("matchMedia", () => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  vi.stubGlobal(
    "BroadcastChannel",
    class {
      set onmessage(handler: () => void) {
        receive = handler;
      }
      postMessage = broadcast;
      close = vi.fn();
    },
  );
  vi.stubGlobal("fetch", http);
  http.mockImplementation(async (url, options) => {
    if (options?.method === "POST") {
      expect(url).toBe("/auth/profile");
      expect(new Headers(options.headers).get("X-Portal-Profile")).toBe("fixture");
      const body = JSON.parse(String(options.body));
      expect(body.version).toBe("v1");
      profile = body.profile;
    }
    return response();
  });
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  sessionStorage.clear();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.resetAllMocks();
});
async function render() {
  await act(async () =>
    root.render(
      <PersonalProvider>
        <HeaderTools />
        <AccountNotice />
        <Benefits />
        <AccountPage />
        <Remember item={service} />
        <Remember item={office} />
        <Remember />
      </PersonalProvider>,
    ),
  );
}
function element<T extends HTMLElement = HTMLElement>(selector: string) {
  const node = host.querySelector<T>(selector);
  if (!node) throw Error(selector);
  return node;
}
async function click(label: string) {
  const button = Array.from(host.querySelectorAll("button")).find(
    (b) => (b.getAttribute("aria-label") ?? b.textContent) === label,
  );
  if (!button) throw Error(label);
  await act(async () => button.click());
}
async function select(index: number, value: string) {
  const node = host.querySelectorAll("select").item(index);
  node.value = value;
  await act(async () => {
    node.dispatchEvent(new Event("change", { bubbles: true }));
  });
}
async function submit(path: string) {
  const form = element<HTMLFormElement>(`form[action="/auth/${path}"]`);
  await act(async () => {
    form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
  });
  return form.querySelector("input")?.value;
}
test("Gäste erhalten Hilfe zum Merken, ohne ein Profil anzulegen", async () => {
  http.mockResolvedValueOnce(new Response(null, { status: 204 }));
  location.hash = "#login-error";
  await render();
  expect(host.textContent).toContain("Anmeldung abgebrochen");
  expect(element(".benefits").textContent).toContain("Registrieren");
  await click("Leistung merken");
  expect(element(".personal-hint").textContent).toContain("allen Geräten");
  await click("Leistung merken");
  expect(host.querySelector(".personal-hint")).toBeNull();
  await click("Als bevorzugten Ort speichern");
  expect(element(".personal-hint").textContent).toContain("künftige Besuche");
  expect(await submit("login")).toBe("/de/");
  expect(http).toHaveBeenCalledTimes(1);
});
test("Kontosymbol, Ortsbezug, Merkliste und Einzelentfernung", async () => {
  await render();
  expect(element(".header-tools .account").getAttribute("href")).toBe("/de/orte/2-west/konto/");
  expect(host.querySelector(".benefits")).toBeNull();
  await click("Leistung merken");
  await click("Behörde merken");
  expect(profile.items).toEqual([service, office]);
  expect(Array.from(host.querySelectorAll("li a"), (a) => a.getAttribute("href"))).toEqual([
    "/de/orte/2-west/leistungen/4/",
    "/de/orte/3-ost/behoerden/5/",
  ]);
  await click("Entfernen · Amt");
  expect(profile.items).toEqual([service]);
  await click("Gemerkt");
  expect(profile.items).toEqual([]);
  await click("Als bevorzugten Ort speichern");
  expect(profile.area).toBe("2");
  await click("Bevorzugten Ort entfernen");
  expect(profile.area).toBeUndefined();
  expect(host.textContent).toContain("Gespeichert");
  await act(async () => {
    vi.advanceTimersByTime(2500);
  });
  expect(host.textContent).not.toContain("Gespeichert");
});
test("Ort und Sprache ändern, Löschen abbrechen und bestätigen", async () => {
  profile = { items: [{ ...office, area: "99" }], display: { size: "125", links: true } };
  await render();
  expect(host.textContent).toContain("Nicht verfügbar");
  await select(0, "3");
  await select(1, "en");
  expect(element('.personal-columns a[href="/en/orte/3-ost/"]').textContent).toContain("Ost");
  await select(1, "de");
  expect(profile.language).toBe("de");
  await select(1, "");
  await select(0, "");
  expect(profile.area).toBeUndefined();
  expect(profile.language).toBeUndefined();
  await click("Gespeicherte Anzeige zurücksetzen");
  expect(profile.display).toBeUndefined();
  await click("Merkliste und Einstellungen löschen");
  await click("Abbrechen");
  expect(profile.items).toHaveLength(1);
  await click("Merkliste und Einstellungen löschen");
  await click("Jetzt löschen");
  expect(profile).toEqual({ items: [] });
  expect(host.textContent).not.toContain("Jetzt löschen");
});
test("Anzeige bleibt bis zum ausdrücklichen Speichern lokal", async () => {
  await render();
  const dialog = element<HTMLDialogElement>("dialog");
  dialog.showModal = vi.fn();
  dialog.close = vi.fn();
  await click("Barrierefreiheit");
  expect(dialog.showModal).toHaveBeenCalledOnce();
  await click("Dunklen Modus einschalten");
  await act(async () => element(".sizes label:last-child input").click());
  await act(async () => element('input[type="checkbox"]').click());
  expect(document.documentElement.dataset.scale).toBe("150");
  expect(profile.display).toBeUndefined();
  await click("Anzeige im Konto speichern");
  expect(profile.display).toMatchObject({ size: "150", contrast: true, dark: true });
  await click("Zurücksetzen");
  expect(document.documentElement.dataset.scale).toBe("100");
  await click("Schließen");
  expect(dialog.close).toHaveBeenCalledOnce();
});
test("Startpräferenz und Abmeldung mit Benachrichtigung anderer Tabs", async () => {
  profile = { items: [], area: "3", language: "en" };
  location.pathname = "/";
  await render();
  expect(replace).toHaveBeenCalledWith("/en/orte/3-ost/");
  expect(await submit("logout")).toBe("/de/konto/");
  expect(broadcast).toHaveBeenCalledWith("logout");
  await act(async () => receive());
  expect(host.querySelector(".personal-body")).toBeNull();
});
test("Ausfall und Sitzungsablauf lassen keine alten Profildaten stehen", async () => {
  profile = { items: [service] };
  location.search = "?q=suche";
  await render();
  expect(replace).not.toHaveBeenCalled();
  http.mockRejectedValueOnce(Error("offline"));
  await click("Behörde merken");
  expect(host.textContent).toContain("Speichern fehlgeschlagen");
  expect(profile.items).toEqual([service]);
  await act(async () => {
    vi.advanceTimersByTime(30000);
  });
  expect(host.textContent).not.toContain(service.name);
  expect(host.querySelector(".benefits")).toBeTruthy();
});
test.each([401, 403, 409])("Speichern mit Status %i erzwingt neue Prüfung", async (status) => {
  await render();
  http.mockResolvedValueOnce(new Response(null, { status }));
  await click("Leistung merken");
  expect(reload).toHaveBeenCalledOnce();
  expect(profile.items).toEqual([]);
});
test("Veraltete Profilantwort nach Seitenwechsel wird verworfen", async () => {
  let resolve!: (value: Response) => void;
  http.mockReturnValueOnce(
    new Promise<Response>((done) => {
      resolve = done;
    }),
  );
  await render();
  expect(host.textContent).toContain("geladen");
  await act(async () => {
    window.dispatchEvent(new Event("pagehide"));
  });
  await act(async () => resolve(response()));
  expect(host.querySelector(".personal-body")).toBeNull();
  await act(async () => {
    window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
  });
  expect(host.querySelector(".personal-body")).toBeTruthy();
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
  await act(async () => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
  expect(host.querySelector(".personal-body")).toBeNull();
  hidden.mockReturnValue(false);
  http.mockResolvedValueOnce(new Response(null, { status: 503 }));
  await act(async () => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
  expect(element('[role="alert"]').textContent).toContain("nicht verfügbar");
});
test("Ohne Profilfunktion wird nur die Sitzung gelesen", async () => {
  portal.view.profileName = undefined;
  await render();
  expect(http).toHaveBeenCalledWith("/auth/session", { cache: "no-store" });
  expect(host.textContent).toContain("Angemeldet");
  expect(host.querySelector(".remember")).toBeNull();
});
test("Ohne Anmeldung bleibt die Anzeige im Sitzungsspeicher", async () => {
  portal.view.login = undefined;
  sessionStorage.setItem("portal-theme", "dark");
  await render();
  expect(http).not.toHaveBeenCalled();
  await click("Hellen Modus einschalten");
  expect(sessionStorage.getItem("portal-display")).toContain('"dark":false');
  await click("Zurücksetzen");
  expect(sessionStorage.getItem("portal-display")).toBeNull();
});
