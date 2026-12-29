import { type RefObject, useEffect, useState } from "react";
import { z } from "zod";
import { usePortal } from "./navigation";

const preferences = z.object({
  size: z.enum(["100", "125", "150"]).default("100"),
  dark: z.boolean().optional(),
  contrast: z.boolean().optional(),
  links: z.boolean().default(false),
  motion: z.boolean().optional(),
});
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
  const { view } = usePortal();
  const [choice, setChoice] = useState<Preferences>(defaults);
  useEffect(() => setChoice(restore()), []);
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
    setChoice(next);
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
    dark,
    contrast,
    motion,
    update: (value: Partial<Preferences>) => change({ ...choice, ...value }),
    toggle: () => change({ ...choice, dark: !dark }),
    reset: () => change(defaults),
  };
}

export function DisplayDialog({
  dialog,
  display,
}: {
  dialog: RefObject<HTMLDialogElement | null>;
  display: ReturnType<typeof useDisplay>;
}) {
  const { t, view } = usePortal();
  const settings = [
    ["contrast", t("Kontrast erhöhen", "Increase contrast")],
    ["dark", t("Dunkelmodus", "Dark mode")],
    ["links", t("Links unterstreichen", "Underline links")],
    ["motion", t("Bewegungen reduzieren", "Reduce motion")],
  ] as const;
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
        <button type="button" className="dismiss" onClick={display.reset}>
          {t("Zurücksetzen", "Restore defaults")}
        </button>
      </div>
    </dialog>
  );
}
