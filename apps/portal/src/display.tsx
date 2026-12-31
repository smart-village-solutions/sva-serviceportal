import { type RefObject, useEffect, useState } from "react";
import type { z } from "zod";
import { usePersonal } from "./personal";
import { usePortalSettings } from "./portal-settings";
import { preferences } from "./preferences";

type Preferences = z.infer<typeof preferences>;
const key = "portal-display";
const defaults = preferences.parse({});
function restore() {
  try {
    const saved = sessionStorage.getItem(key);
    if (saved) return preferences.parse(JSON.parse(saved));
    const old = sessionStorage.getItem("portal-theme");
    if (old === "dark" || old === "light") return { ...defaults, dark: old === "dark" };
  } catch {
    /* Die Bedienung funktioniert auch ohne Browserspeicher. */
  }
  return defaults;
}
function useSystem(query: string) {
  const [active, setActive] = useState(false);
  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setActive(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, [query]);
  return active;
}
export function useDisplay() {
  const { view } = usePortalSettings();
  const { snapshot, active } = usePersonal();
  const [local, setLocal] = useState<Preferences>(defaults);
  const [temporary, setTemporary] = useState<{ owner: string; choice: Preferences }>();
  useEffect(() => setLocal(restore()), []);
  const identity = JSON.stringify([snapshot?.binding, snapshot?.profile.display]);
  const choice =
    snapshot && temporary?.owner === identity
      ? temporary.choice
      : (snapshot?.profile.display ?? local);

  const systemDark = useSystem("(prefers-color-scheme: dark)");
  const systemContrast = useSystem("(prefers-contrast: more)");
  const systemMotion = useSystem("(prefers-reduced-motion: reduce)");
  const dark = view.presentation.features.theme && (choice.dark ?? systemDark);
  const contrast = choice.contrast ?? systemContrast;
  const motion = choice.motion ?? systemMotion;
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = dark ? "dark" : "light";
    root.dataset.scale = choice.size;
    root.classList.toggle("more-contrast", contrast);
    root.classList.toggle("show-links", choice.links);
    root.classList.toggle("reduce-motion", motion);
  }, [dark, choice, contrast, motion]);
  function change(next: Preferences) {
    if (snapshot) {
      setTemporary({ owner: identity, choice: next });
      return;
    }
    setLocal(next);
    if (active) return;
    try {
      sessionStorage.removeItem("portal-theme");
      if (next === defaults) sessionStorage.removeItem(key);
      else sessionStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* Änderungen gelten bis zum Neuladen. */
    }
  }
  return {
    ...choice,
    choice,
    dark,
    contrast,
    motion,
    update: (value: Partial<Preferences>) => change({ ...choice, ...value }),
    toggle: () => change({ ...choice, dark: !dark }),
    reset: () => change(defaults),
  };
}

function DisplaySettings({ display }: Readonly<{ display: ReturnType<typeof useDisplay> }>) {
  const { t, view } = usePortalSettings();
  const settings = [
    ["contrast", t("Kontrast erhöhen", "Increase contrast")],
    ["dark", t("Dunkelmodus", "Dark mode")],
    ["links", t("Links unterstreichen", "Underline links")],
    ["motion", t("Bewegungen reduzieren", "Reduce motion")],
  ] as const;
  return (
    <>
      {" "}
      <fieldset>
        <legend>{t("Schriftgröße", "Text size")}</legend>
        <div className="sizes">
          {(["100", "125", "150"] as const).map((size) => (
            <label key={size}>
              <input
                type="radio"
                name="scale"
                checked={display.size === size}
                onChange={() => display.update({ size })}
              />
              <span>{size} %</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        {settings
          .filter(([name]) => name !== "dark" || view.presentation.features.theme)
          .map(([name, label]) => (
            <label className="display-row" key={name}>
              {label}
              <input
                type="checkbox"
                checked={display[name]}
                onChange={(event) => display.update({ [name]: event.currentTarget.checked })}
              />
            </label>
          ))}
      </div>
    </>
  );
}
export function DisplayDialog({
  dialog,
  display,
}: Readonly<{
  dialog: RefObject<HTMLDialogElement | null>;
  display: ReturnType<typeof useDisplay>;
}>) {
  const { t } = usePortalSettings();
  const { snapshot, save, saving, error, notice } = usePersonal();

  return (
    <dialog ref={dialog} className="display-dialog" aria-labelledby="display-heading">
      <div className="stack">
        <div className="display-title">
          <h2 id="display-heading">{t("Barriere\u00adfreiheit", "Accessi\u00adbility")}</h2>
          <button
            type="button"
            className="dismiss"
            aria-label={t("Schließen", "Close")}
            onClick={() => dialog.current?.close()}
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>

        <DisplaySettings display={display} />
        {snapshot && (
          <>
            <button
              type="button"
              className="personal-button"
              disabled={saving}
              onClick={() => void save({ ...snapshot.profile, display: display.choice })}
            >
              {t("Anzeige im Konto speichern", "Save display settings to account")}
            </button>
            <p>
              <output>{error || notice}</output>
            </p>
          </>
        )}
        <button type="button" className="dismiss" onClick={display.reset}>
          {t("Zurücksetzen", "Restore defaults")}
        </button>
      </div>
    </dialog>
  );
}
