import { Bookmark, MapPin, Settings2, UserRound, X } from "lucide-react";
import { useId, useState } from "react";
import { usePersonal } from "./personal";
import { orderedAreas } from "./place-selector";
import { usePortal } from "./portal-context";
import { bookmarkKey, type Bookmark as Item, type Profile } from "./preferences";
import { publicPath } from "./public-path";
import { Shortcut } from "./shortcuts";
import "./account.css";

function LoginForm({
  logout = false,
  compact = false,
}: Readonly<{ logout?: boolean; compact?: boolean }>) {
  const { view, t, params } = usePortal();
  const login = t("Anmelden", "Sign in");
  const signIn = view.login ? `${login} · ${view.login}` : login;
  const label = logout ? t("Vom Portal abmelden", "Sign out of portal") : signIn;
  return (
    <form
      method="post"
      action={logout ? "/auth/logout" : "/auth/login"}
      onSubmit={(event) => {
        if (logout && typeof BroadcastChannel !== "undefined") {
          const channel = new BroadcastChannel("portal-session");
          channel.postMessage("logout");
          channel.close();
        }
        const field = event.currentTarget.elements.namedItem("back");
        if (field instanceof HTMLInputElement)
          field.value =
            location.pathname === "/"
              ? publicPath(view, params)
              : location.pathname + location.search;
      }}
    >
      <input type="hidden" name="back" defaultValue="/de/" />
      <button
        className={compact ? undefined : "personal-button"}
        type="submit"
        aria-label={compact ? label : undefined}
        title={compact ? label : undefined}
      >
        {compact ? <UserRound aria-hidden="true" size={23} /> : label}
      </button>
    </form>
  );
}

function title(viewName: string | undefined, lang: string) {
  return lang === "en" ? "My portal" : viewName || "Mein Portal";
}
export function Account() {
  const { view, t, params, area } = usePortal();
  const { active, snapshot, error } = usePersonal();
  if (active === null && !error) return null;
  const label = t("Persönlicher Bereich", "Personal account");
  if (active && snapshot)
    return (
      <a
        className="account"
        aria-label={label}
        title={label}
        aria-current={params.page === "konto" ? "page" : undefined}
        href={publicPath(view, { page: "konto", area, lang: params.lang })}
      >
        <UserRound aria-hidden="true" size={23} />
      </a>
    );
  return <LoginForm logout={active !== false} compact />;
}

export function AccountNotice() {
  const { t } = usePortal();
  const { active, snapshot, error } = usePersonal();
  if (active === null && !error) return null;
  const cancelled = location.hash === "#login-error";
  if (!cancelled && (snapshot || (!error && !active))) return null;
  return (
    <div className="wrap">
      {cancelled && (
        <p>
          <output>
            {t(
              "Anmeldung abgebrochen oder nicht verfügbar. Sie können ohne Anmeldung weitersuchen.",
              "Sign-in cancelled or unavailable. You can continue without signing in.",
            )}
          </output>
        </p>
      )}
      {!snapshot && error && <p role="alert">{error}</p>}
      {!snapshot && active && <span>{t("Angemeldet", "Signed in")}</span>}
    </div>
  );
}
export function AccountPage() {
  const { view, t, lang } = usePortal();
  const { active, snapshot, error } = usePersonal();
  return (
    <div className="personal-page stack">
      <nav aria-label={t("Brotkrumennavigation", "Breadcrumb")}>
        <Shortcut page="start" /> <span aria-hidden="true"> / </span>{" "}
        {title(view.profileName, lang)}
      </nav>
      <h1>{title(view.profileName, lang)}</h1>
      {snapshot ? <AccountPanel profile={snapshot.profile} /> : null}
      {!snapshot && active === false && (
        <section className="info stack">
          <h2>{t("Ihre Merkliste und Einstellungen", "Your bookmarks and preferences")}</h2>
          <p>
            {t(
              "Melden Sie sich an, um Ihre gespeicherten Leistungen, Behörden und Einstellungen zu öffnen.",
              "Sign in to see your saved services, offices and preferences.",
            )}
          </p>
          <LoginForm />
        </section>
      )}
      {!snapshot && active !== false && (
        <p>
          <output>
            {error || t("Persönlicher Bereich wird geladen …", "Loading your account…")}
          </output>
        </p>
      )}
    </div>
  );
}
function preferredLanguage(value: string) {
  return value === "en" || value === "de" ? value : undefined;
}

function Bookmarks({ profile }: Readonly<{ profile: Profile }>) {
  const { t } = usePortal();
  return (
    <section className="stack">
      <h2>
        <Bookmark aria-hidden="true" />
        {t("Meine Merkliste", "My bookmarks")}
      </h2>
      {profile.items.length === 0 ? (
        <p>
          {t(
            "Öffnen Sie eine Leistung oder Behörde und wählen Sie „Merken“.",
            "Open a service or office to bookmark it.",
          )}
        </p>
      ) : (
        <ul>
          {profile.items.map((item) => (
            <SavedItem key={bookmarkKey(item)} item={item} />
          ))}
        </ul>
      )}
      <div className="personal-heading">
        <Shortcut page="suche" />
        <Shortcut page="behoerden" />
      </div>
    </section>
  );
}
function AreaPreference({ profile }: Readonly<{ profile: Profile }>) {
  const { view, t, area } = usePortal();
  const { save, saving } = usePersonal();
  return (
    <>
      {" "}
      <label>
        {t("Bevorzugte Gemeinde", "Preferred location")}
        <select
          value={profile.area ?? ""}
          disabled={saving}
          onChange={(event) => void save({ ...profile, area: event.target.value || undefined })}
        >
          <option value="">{t("Keine Präferenz", "No preference")}</option>
          {orderedAreas(view)
            .filter(([id]) => id !== view.defaultAreaId)
            .map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
        </select>
      </label>
      <p>
        {t(
          "Gilt beim nächsten Start. Ein Link mit Ortsangabe hat Vorrang.",
          "Used on your next visit. Links to a specific location take priority.",
        )}
      </p>
      {profile.area && profile.area !== area && view.areas[profile.area] && (
        <a
          href={publicPath(view, {
            area: profile.area,
            lang: profile.language === "en" ? "en" : undefined,
          })}
        >
          {t("Öffnen", "Open")} · {view.areas[profile.area]}
        </a>
      )}
    </>
  );
}
function PreferencesPanel({ profile }: Readonly<{ profile: Profile }>) {
  const { view, t } = usePortal();
  const { save, saving } = usePersonal();
  return (
    <section className="stack">
      <h2>
        <Settings2 aria-hidden="true" />
        {t("Meine Einstellungen", "My preferences")}
      </h2>
      <AreaPreference profile={profile} />{" "}
      <label>
        {t("Sprache beim Start", "Start language")}
        <select
          disabled={saving}
          value={profile.language ?? ""}
          onChange={(event) =>
            void save({
              ...profile,
              language: preferredLanguage(event.target.value),
            })
          }
        >
          <option value="">{t("Keine Präferenz", "No preference")}</option>
          <option value="de">Deutsch</option>
          {view.presentation.languages.includes("en") && <option value="en">English</option>}
        </select>
      </label>
      <p>
        {t(
          "Anzeigeoptionen können Sie im Menü „Barrierefreiheit“ für Ihr Konto speichern.",
          "Save display settings to your account in the Accessibility menu.",
        )}
      </p>
      {profile.display && (
        <button
          type="button"
          className="dismiss"
          disabled={saving}
          onClick={() => void save({ ...profile, display: undefined })}
        >
          {t("Gespeicherte Anzeige zurücksetzen", "Clear saved display settings")}
        </button>
      )}
    </section>
  );
}
function ClearAccount() {
  const { t } = usePortal();
  const { save, saving } = usePersonal();
  const [confirm, setConfirm] = useState(false);
  return confirm ? (
    <div className="stack">
      <p>
        {t(
          "Alle Merkeinträge und Einstellungen löschen? Ihr Login bleibt erhalten.",
          "Clear all bookmarks and preferences? Your login will be kept.",
        )}
      </p>
      <div className="personal-heading">
        <button
          className="dismiss"
          type="button"
          disabled={saving}
          onClick={() => setConfirm(false)}
        >
          {t("Abbrechen", "Cancel")}
        </button>
        <button
          className="personal-button"
          type="button"
          disabled={saving}
          onClick={async () => {
            if (await save({ items: [] })) setConfirm(false);
          }}
        >
          {t("Jetzt löschen", "Delete now")}
        </button>
      </div>
    </div>
  ) : (
    <button type="button" className="dismiss" onClick={() => setConfirm(true)}>
      {t("Merkliste und Einstellungen löschen", "Delete bookmarks and preferences")}
    </button>
  );
}
function AccountPanel({ profile }: Readonly<{ profile: Profile }>) {
  const { view, t } = usePortal();

  const { error, notice } = usePersonal();
  return (
    <div className="personal-body">
      <div className="personal-heading">
        <span>
          {t("Angemeldet", "Signed in")} · {view.login}
        </span>
        <LoginForm logout />
      </div>
      <p className="privacy-note">
        {t(
          "Das Portal speichert Ihre Auswahl für dieses Konto. Hier können Sie die Merkliste und Ihre Einstellungen löschen.",
          "Your choices are saved in the portal for this account. You can delete individual items or all data here.",
        )}
      </p>
      <div className="personal-columns">
        <Bookmarks profile={profile} />
        <PreferencesPanel profile={profile} />
      </div>
      <p>
        <output>{error || notice}</output>
      </p>

      <ClearAccount />
    </div>
  );
}
function SavedItem({ item }: Readonly<{ item: Item }>) {
  const { view, t, params, area } = usePortal();
  const { snapshot, save, saving } = usePersonal();
  const office = item.kind === "office";
  const place = office ? item.area : area;
  const url = publicPath(view, {
    area: place,
    lang: params.lang,
    ...(office ? { office: item.id, page: "behoerden" as const } : { service: item.id }),
  });
  return (
    <li>
      <div>
        {view.areas[place] ? (
          <a href={url}>{item.name}</a>
        ) : (
          <span>
            {item.name} · {t("Nicht verfügbar", "Unavailable")}
          </span>
        )}
        <small>
          {office ? t("Behörde", "Office") : t("Leistung", "Service")} · {view.areas[place]}
        </small>
      </div>
      <button
        type="button"
        className="dismiss"
        disabled={saving}
        aria-label={`${t("Entfernen", "Remove")} · ${item.name}`}
        onClick={() =>
          snapshot &&
          void save({
            ...snapshot.profile,
            items: snapshot.profile.items.filter((b) => bookmarkKey(b) !== bookmarkKey(item)),
          })
        }
      >
        <X aria-hidden="true" />
      </button>
    </li>
  );
}
export function Benefits() {
  const { view, t, lang } = usePortal();
  const { active } = usePersonal();
  if (active !== false || view.profileName === undefined) return null;
  return (
    <section className="benefits" aria-labelledby="benefits-title">
      <div>
        <h2 id="benefits-title">{title(view.profileName, lang)}</h2>
        <ul>
          <li>
            <Bookmark aria-hidden="true" />
            {t(
              "Leistungen und Behörden auf allen Geräten wiederfinden",
              "Find saved services and offices on any device",
            )}
          </li>
          <li>
            <MapPin aria-hidden="true" />
            {t("Mit Ihrer Gemeinde starten", "Start with your preferred location")}
          </li>
          <li>
            <Settings2 aria-hidden="true" />
            {t("Sprache und Anzeige speichern", "Save language and display preferences")}
          </li>
        </ul>
      </div>
      <div>
        <LoginForm />
        {view.registration && (
          <p>
            {t(
              "Noch kein Konto? Wählen Sie auf der Anmeldeseite „Registrieren“.",
              "New here? Choose Register on the sign-in page.",
            )}
          </p>
        )}
      </div>
    </section>
  );
}

function bookmarkLabels(
  t: ReturnType<typeof usePortal>["t"],
  item: Item | undefined,
  saved: boolean,
) {
  if (!item)
    return {
      label: saved
        ? t("Bevorzugten Ort entfernen", "Remove preferred location")
        : t("Als bevorzugten Ort speichern", "Save preferred location"),
    };
  if (saved)
    return {
      label: t("Gemerkt", "Saved"),
      description: t("Aus der Merkliste entfernen", "Remove bookmark"),
    };
  return {
    label: t("Merken", "Save"),
    name:
      item.kind === "office"
        ? t("Behörde merken", "Save office")
        : t("Leistung merken", "Save service"),
  };
}

function LoginHint({ item }: Readonly<{ item?: Item }>) {
  const { t } = usePortal();
  return (
    <div className="personal-hint">
      <p>
        {item
          ? t(
              "Melden Sie sich an, um diesen Eintrag auf allen Geräten wiederzufinden.",
              "Sign in to find this bookmark on all your devices.",
            )
          : t(
              "Nach dem Anmelden können Sie diesen Ort für künftige Besuche speichern.",
              "Sign in to save this location for future visits.",
            )}
      </p>
      <LoginForm />
    </div>
  );
}
export function Remember({ item }: Readonly<{ item?: Item }>) {
  const { area, view, t } = usePortal();
  const { active, snapshot, save, saving, error } = usePersonal();
  const descriptionId = useId();
  const [open, setOpen] = useState(false);
  if (view.profileName === undefined || active === null || (!item && area === view.defaultAreaId))
    return null;
  const profile = snapshot?.profile;
  const saved = item
    ? profile?.items.some((b) => bookmarkKey(b) === bookmarkKey(item))
    : profile?.area === area;
  const { label, description, name } = bookmarkLabels(t, item, !!saved);
  function toggle() {
    if (!profile) {
      setOpen(!open);
      return;
    }
    if (!item) {
      void save({ ...profile, area: saved ? undefined : area });
      return;
    }
    const items = saved
      ? profile.items.filter((b) => bookmarkKey(b) !== bookmarkKey(item))
      : [...profile.items, item];
    void save({ ...profile, items });
  }
  return (
    <div className="remember">
      <button
        type="button"
        className="dismiss"
        disabled={saving}
        aria-expanded={active ? undefined : open}
        aria-pressed={active ? !!saved : undefined}
        onClick={toggle}
        title={description}
        aria-label={name}
        aria-describedby={description ? descriptionId : undefined}
      >
        <Bookmark aria-hidden="true" fill={saved ? "currentColor" : "none"} />
        {label}
      </button>
      <span hidden id={descriptionId}>
        {description}
      </span>
      {!active && open && <LoginHint item={item} />}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
