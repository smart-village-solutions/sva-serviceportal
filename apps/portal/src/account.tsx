import { useEffect, useState } from "react";
import { usePortal } from "./navigation";

export function Account() {
  const { view, t } = usePortal();
  const [active, setActive] = useState<boolean | null>(null);
  useEffect(() => {
    if (view.login === undefined) return;
    const controller = new AbortController();
    function refresh() {
      setActive(null);
      fetch("/auth/session", { cache: "no-store", signal: controller.signal })
        .then((r) => {
          if (!controller.signal.aborted && [200, 204].includes(r.status))
            setActive(r.status === 200);
        })
        .catch(() => {});
    }
    refresh();
    window.addEventListener("pageshow", refresh);
    return () => {
      controller.abort();
      window.removeEventListener("pageshow", refresh);
    };
  }, [view.login]);
  if (view.login === undefined || active === null) return null;
  const label = view.login || t("Serviceportal", "Service portal");
  return (
    <div className="account">
      {window.location.hash === "#login-error" && (
        <p role="status">
          {t(
            "Anmeldung abgebrochen oder nicht verfügbar. Sie können ohne Anmeldung weitersuchen.",
            "Sign-in cancelled or unavailable. You can continue without signing in.",
          )}
        </p>
      )}
      <form
        method="post"
        action={active ? "/auth/logout" : "/auth/login"}
        onSubmit={(event) => {
          const field = event.currentTarget.elements.namedItem("back");
          if (field instanceof HTMLInputElement)
            field.value =
              (window.location.pathname === "/" ? t("/de/", "/en/") : window.location.pathname) +
              window.location.search;
        }}
      >
        <input type="hidden" name="back" defaultValue="/de/" />
        {active && <span>{t("Angemeldet", "Signed in")} · </span>}
        <button className="place" type="submit">
          {active
            ? t("Vom Portal abmelden", "Sign out of portal")
            : `${view.registration ? t("Anmelden oder registrieren", "Sign in or register") : t("Anmelden", "Sign in")} · ${label}`}
        </button>
      </form>
    </div>
  );
}
