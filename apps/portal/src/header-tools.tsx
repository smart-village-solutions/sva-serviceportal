import { Account } from "./account";
import { DisplayDialog, useDisplay } from "./display";
import { Go, usePortal } from "./navigation";

const icons = {
  moon: "M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5",
  access:
    "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM13.3 6.7a1.3 1.3 0 1 1-2.6 0 1.3 1.3 0 1 1 2.6 0ZM6.5 9.5 12 11l5.5-1.5M12 11v3l-3 4.5M12 14l3 4.5",
  globe: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2C6 7 6 17 12 22 18 17 18 7 12 2Z",
};
function Icon({ name }: Readonly<{ name: keyof typeof icons }>) {
  return (
    <svg
      aria-hidden="true"
      width="23"
      height="23"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={icons[name]} />
    </svg>
  );
}

function LanguageLink() {
  const { params, t } = usePortal();
  const language = t("English", "Deutsch");
  return (
    <Go
      to={{
        ...params,
        offset: params.page === "suche" ? undefined : params.offset,
        lang: params.lang ? undefined : "en",
      }}
      label={language}
      title={language}
    >
      <Icon name="globe" />
    </Go>
  );
}
export function HeaderTools() {
  const { t, displayDialog: dialog, view } = usePortal();

  const display = useDisplay();
  const accessibility = t("Barrierefreiheit", "Accessibility");
  const theme = display.dark
    ? t("Hellen Modus einschalten", "Switch to light mode")
    : t("Dunklen Modus einschalten", "Switch to dark mode");

  return (
    <>
      <div className="header-tools">
        {view.presentation.features.theme && (
          <button
            className="theme-toggle"
            onClick={display.toggle}
            type="button"
            aria-label={theme}
            title={theme}
          >
            <Icon name={display.dark ? "sun" : "moon"} />
          </button>
        )}
        <button
          type="button"
          aria-label={accessibility}
          title={accessibility}
          aria-haspopup="dialog"
          onClick={() => dialog.current?.showModal()}
        >
          <Icon name="access" />
        </button>
        {view.presentation.languages.includes("en") && <LanguageLink />}
        <Account />
      </div>
      <DisplayDialog dialog={dialog} display={display} />
    </>
  );
}
