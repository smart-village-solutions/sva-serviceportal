import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePortal } from "./navigation";
import type { Profile, Snapshot } from "./preferences";
import { publicPath } from "./public-path";

type State = {
  active: boolean | null;
  snapshot?: Snapshot;
  saving: boolean;
  error: string;
  notice: string;
  save: (profile: Profile) => Promise<boolean>;
};
const Personal = createContext<State>({
  active: null,
  saving: false,
  error: "",
  notice: "",
  save: () => Promise.resolve(false),
});
export const usePersonal = () => useContext(Personal);

function restoreStart(profile: Profile, view: ReturnType<typeof usePortal>["view"]) {
  const { area, language } = profile;
  const start = location.pathname;
  if (
    (start === "/" || start === "/de/" || start === "/en/") &&
    !location.search &&
    !location.hash
  ) {
    const lang =
      (start === "/en/" || language === "en") && view.presentation.languages.includes("en")
        ? "en"
        : undefined;
    const target = publicPath(view, {
      area: area && view.areas[area] ? area : undefined,
      lang,
    });
    if (target !== start && (lang || area)) location.replace(target);
  }
}
async function readSession(profiles: boolean): Promise<Snapshot | null | undefined> {
  const r = await fetch(profiles ? "/auth/profile" : "/auth/session", { cache: "no-store" });
  if (r.status === 204 || r.status === 401) return null;
  if (!r.ok) throw new Error("Sitzung nicht verfügbar");
  return profiles ? await r.json() : undefined;
}
export function PersonalProvider({ children }: Readonly<{ children: ReactNode }>) {
  const { view, t } = usePortal();
  const [active, setActive] = useState<boolean | null>(null);
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const sequence = useRef(0);
  const initialView = useRef(view);
  const first = useRef(true);
  const enabled = view.login !== undefined;
  const profiles = view.profileName !== undefined;
  const failure = useRef(
    t(
      "Persönliche Daten sind gerade nicht verfügbar. Bitte laden Sie die Seite neu.",
      "Personal data is unavailable. Please reload the page.",
    ),
  ).current;
  useEffect(() => {
    if (!enabled) return;
    let timer: number | undefined;
    function clear() {
      sequence.current++;
      window.clearTimeout(timer);
      setSnapshot(undefined);
      setActive(null);
      setSaving(false);
      setNotice("");
      setError("");
    }
    async function refresh() {
      const ticket = ++sequence.current;
      const here = location.href;
      try {
        const value = await readSession(profiles);
        if (ticket !== sequence.current) return;
        if (value === null) {
          clear();
          setActive(false);
          return;
        }
        setActive(true);
        setSnapshot(value);
        window.clearTimeout(timer);
        if (value)
          timer = window.setTimeout(
            () => {
              clear();
              setActive(false);
            },
            Math.max(1, value.remaining),
          );
        if (first.current && value && here === location.href) {
          first.current = false;
          restoreStart(value.profile, initialView.current);
        }
      } catch {
        if (ticket === sequence.current) {
          clear();
          setError(failure);
        }
      }
    }
    function visibility() {
      if (document.hidden) clear();
      else void refresh();
    }
    function restore(event: PageTransitionEvent) {
      if (event.persisted) void refresh();
    }
    const channel =
      typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel("portal-session");
    if (channel)
      channel.onmessage = () => {
        clear();
        setActive(false);
      };
    void refresh();
    window.addEventListener("pagehide", clear);
    window.addEventListener("pageshow", restore);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      sequence.current++;
      window.clearTimeout(timer);
      channel?.close();
      window.removeEventListener("pagehide", clear);
      window.removeEventListener("pageshow", restore);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [enabled, profiles, failure]);
  const save = useCallback(
    async (profile: Profile) => {
      if (!snapshot || saving) return false;
      const ticket = ++sequence.current;
      setSaving(true);
      setError("");
      setNotice("");
      try {
        const r = await fetch("/auth/profile", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Portal-Profile": snapshot.binding },
          body: JSON.stringify({ profile, version: snapshot.version }),
        });
        if (ticket !== sequence.current) return false;
        if ([401, 403, 409].includes(r.status)) {
          location.reload();
          return false;
        }
        if (!r.ok) throw new Error("Profil nicht gespeichert");
        const next: Snapshot = await r.json();
        if (ticket !== sequence.current) return false;
        setSnapshot(next);
        setNotice(t("Gespeichert", "Saved"));
        window.setTimeout(() => {
          if (ticket === sequence.current) setNotice("");
        }, 2500);
        return true;
      } catch {
        if (ticket === sequence.current)
          setError(
            t(
              "Speichern fehlgeschlagen. Bitte erneut versuchen.",
              "Could not save. Please try again.",
            ),
          );
        return false;
      } finally {
        if (ticket === sequence.current) setSaving(false);
      }
    },
    [snapshot, saving, t],
  );
  const value = useMemo(
    () => ({ active, snapshot, saving, error, notice, save }),
    [active, snapshot, saving, error, notice, save],
  );
  return <Personal.Provider value={value}>{children}</Personal.Provider>;
}
