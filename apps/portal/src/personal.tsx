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
import { usePortalSettings } from "./portal-settings";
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

function restoreStart(profile: Profile, view: ReturnType<typeof usePortalSettings>["view"]) {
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

function watchSession(clear: () => void, refresh: () => Promise<void>, logout: () => void) {
  function visibility() {
    if (document.hidden) clear();
    else void refresh();
  }
  function restore(event: PageTransitionEvent) {
    if (event.persisted) void refresh();
  }
  const channel =
    typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel("portal-session");

  if (channel) channel.onmessage = logout;
  void refresh();
  window.addEventListener("pagehide", clear);
  window.addEventListener("pageshow", restore);
  document.addEventListener("visibilitychange", visibility);
  return () => {
    channel?.close();
    window.removeEventListener("pagehide", clear);
    window.removeEventListener("pageshow", restore);
    document.removeEventListener("visibilitychange", visibility);
  };
}
function useSessionState() {
  const [active, setActive] = useState<boolean | null>(null);
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const sequence = useRef(0);

  const updates = useMemo(
    () => ({ sequence, setSnapshot, setActive, setSaving, setNotice, setError }),
    [],
  );
  return { active, snapshot, saving, error, notice, updates };
}
type SessionState = ReturnType<typeof useSessionState>;
type SessionUpdates = SessionState["updates"];
function startSessionWatch(
  { sequence, setSnapshot, setActive, setSaving, setNotice, setError }: SessionUpdates,
  profiles: boolean,
  failure: string,
  onProfile: (profile: Profile) => void,
) {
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

  function logout() {
    clear();
    setActive(false);
  }
  async function refresh() {
    const ticket = ++sequence.current;
    const here = location.href;
    try {
      const value = await readSession(profiles);
      if (ticket !== sequence.current) return;
      if (value === null) {
        logout();
        return;
      }
      setActive(true);
      setSnapshot(value);
      window.clearTimeout(timer);
      if (value) timer = window.setTimeout(logout, Math.max(1, value.remaining));
      if (value && here === location.href) onProfile(value.profile);
    } catch {
      if (ticket === sequence.current) {
        clear();
        setError(failure);
      }
    }
  }

  const stop = watchSession(clear, refresh, logout);
  return () => {
    sequence.current++;
    window.clearTimeout(timer);
    stop();
  };
}
function useSessionRefresh(state: SessionState) {
  const { view, t } = usePortalSettings();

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
  const { updates } = state;
  useEffect(() => {
    if (!enabled) return;
    return startSessionWatch(updates, profiles, failure, (profile) => {
      if (!first.current) return;
      first.current = false;
      restoreStart(profile, initialView.current);
    });
  }, [enabled, profiles, failure, updates]);
}
function useSaveProfile({ snapshot, saving, updates }: SessionState) {
  const { sequence, setSaving, setError, setNotice, setSnapshot } = updates;
  const { t } = usePortalSettings();
  return useCallback(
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
    [snapshot, saving, t, sequence, setSaving, setError, setNotice, setSnapshot],
  );
}
export function PersonalProvider({ children }: Readonly<{ children: ReactNode }>) {
  const state = useSessionState();
  useSessionRefresh(state);
  const save = useSaveProfile(state);
  const { active, snapshot, saving, error, notice } = state;
  const value = useMemo(
    () => ({ active, snapshot, saving, error, notice, save }),
    [active, snapshot, saving, error, notice, save],
  );
  return <Personal.Provider value={value}>{children}</Personal.Provider>;
}
