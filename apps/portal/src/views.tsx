import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AccountPage, Benefits } from "./account";
import { Detail } from "./detail";
import { Directory, LocalHint } from "./directory";
import { heroSource, heroWidths } from "./hero";
import { MapPage } from "./map-page";
import { Go, Rows } from "./navigation";
import { Button, formText, PlaceSelector } from "./place-selector";
import { usePortal } from "./portal-context";
import { findInitials, recall, remember } from "./research";
import { Retry } from "./retry";
import { Shortcut } from "./shortcuts";
import { TopicPreview } from "./topic-grid";

function Suggestions({ text }: Readonly<{ text: string }>) {
  const { area, lang } = usePortal();
  const [titles, setTitles] = useState<string[]>([]);
  const prefix = text.trim().toLocaleUpperCase(lang);
  const letter = prefix.length >= 3 ? prefix.slice(0, 1) : "";
  useEffect(() => {
    if (!/^[A-ZÄÖÜ]$/.test(letter)) return;
    let active = true;
    const timer = setTimeout(() => {
      void findInitials({ data: { area, letter, language: lang } })
        .then((rows) => {
          if (active) setTitles(rows);
        })
        .catch(() => {});
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [area, letter, lang]);
  return (
    <datalist id="service-suggestions">
      {titles
        .filter((x) => x.toLocaleUpperCase(lang).startsWith(prefix))
        .slice(0, 6)
        .map((title) => (
          <option key={title} value={title}>
            {title}
          </option>
        ))}
    </datalist>
  );
}
function Search() {
  const { t, params, area, lang } = usePortal();
  const [text, setText] = useState("");
  const navigate = useNavigate({ from: "/" });
  return (
    <search aria-label={t("Leistung suchen", "Search services")}>
      <form
        className="search"
        method="post"
        onSubmit={(e) => {
          e.preventDefault();
          const text = formText(e.currentTarget, "q").trim();
          if (text)
            void navigate({
              search: { area: params.area, lang: params.lang, page: "suche", ref: remember(text) },
            });
        }}
      >
        <div className="kern-form-input">
          <label htmlFor="anliegen" className="kern-label">
            {t("Ihr Anliegen", "Your request")}
          </label>
          <input
            key={params.ref ?? "empty"}
            className="kern-form-input__input"
            type="search"
            id="anliegen"
            name="q"
            list={text.trim().length >= 3 ? "service-suggestions" : undefined}
            onChange={(event) => setText(event.currentTarget.value)}
            maxLength={120}
            required
            pattern=".*\S.*"
            defaultValue={recall(params.ref)}
            placeholder={t("Suchbegriff eingeben", "Enter a search term")}
          />
          <Suggestions
            key={JSON.stringify([area, lang, text.trim().slice(0, 1).toUpperCase(), params.ref])}
            text={text}
          />
        </div>
        <Button>{t("Suchen", "Search")}</Button>
      </form>
    </search>
  );
}
function LocalSupport() {
  const { view, t } = usePortal();
  const visible = (item: string) => view.presentation.navigation.includes(item);
  if (!["map", "offices", "help"].some(visible)) return null;
  return (
    <section className="local stack">
      <h2>{t("Vor Ort und persönlich", "Local support")}</h2>
      {visible("map") && (
        <Go to={{ page: "karte" }}>{t("Orte auf der Karte", "Locations on the map")}</Go>
      )}
      {visible("offices") && (
        <Go to={{ page: "behoerden" }}>
          {t("Behörden und Einrichtungen", "Offices and institutions")}
        </Go>
      )}
      {visible("help") && <Shortcut page="hilfe" />}
    </section>
  );
}
function Home() {
  const { result, t, view, lang } = usePortal();
  const config = view.presentation;
  const visible = (item: string) => config.navigation.includes(item);
  if (result.type !== "page") return null;
  return (
    <>
      <section className="hero">
        {config.hero && (
          <picture className="hero-picture">
            <source
              type="image/webp"
              sizes="(max-width: 480px) calc(100vw - 28px), (max-width: 1160px) calc(100vw - 40px), 1120px"
              srcSet={heroWidths
                .map((width) => `${heroSource(config.hero, width)} ${width}w`)
                .join(", ")}
            />
            <img
              className="hero-landscape"
              src={config.hero}
              alt=""
              width="1792"
              height="768"
              fetchPriority="high"
            />
          </picture>
        )}
        <div className="hero-content stack">
          <div className="intro stack">
            <h1>{config.headline[lang]}</h1>
            <p>{config.intro[lang]}</p>
          </div>
          <Search />
          {visible("map") && (
            <Go to={{ page: "karte" }}>
              {t("Ort auf der Karte auswählen", "Select a location on the map")}
            </Go>
          )}
        </div>
      </section>
      {result.popular.length > 0 && (
        <section className="stack popular">
          <h2>{t("Häufig gesucht", "Popular services")}</h2>
          <Rows items={result.popular} />
        </section>
      )}
      <Benefits />
      {visible("topics") && <TopicPreview />}
      {visible("az") && <Directory />}
      <LocalSupport />
    </>
  );
}
function Failure() {
  const { result, params, t } = usePortal();
  if (result.type !== "failure") return null;
  if (result.missing)
    return (
      <>
        <h1>
          {params.service
            ? t("Leistung nicht gefunden", "Service not found")
            : t("Seite nicht gefunden", "Page not found")}
        </h1>
        <Go to={{ page: "suche" }}>{t("Neue Suche", "New search")}</Go>
      </>
    );
  return (
    <>
      <section role="alert" className="stack">
        <h1>{t("Auskunft vorübergehend nicht verfügbar", "Service temporarily unavailable")}</h1>
        <p>
          {result.wait > 0
            ? t("Bitte warten Sie vor der nächsten Abfrage.", "Please wait before trying again.")
            : t("Versuchen Sie es später erneut.", "Please try again later.")}
        </p>
      </section>
      <Retry key={result.attempt} wait={result.wait} />
      {result.wait === 0 && <Search />}
      <Go to={{ page: "hilfe" }}>{t("Hilfe", "Help")}</Go>
    </>
  );
}
export function Content() {
  const { params, t, result } = usePortal();
  if (result.type === "required")
    return (
      <>
        <h1>{t("Für welchen Ort suchen Sie?", "Which location are you interested in?")}</h1>
        <p>
          {t("Wählen Sie zuerst eine Stadt oder Gemeinde.", "Choose a town or municipality first.")}
        </p>
        <PlaceSelector requiredLocal />
      </>
    );
  if (result.type === "invalid-area")
    return (
      <>
        <h1>{t("Ort auswählen", "Select a location")}</h1>
        <p role="alert">
          {t(
            "Dieser Ort ist im Portal nicht verfügbar. Bitte wählen Sie einen anderen Ort.",
            "Please select a location covered by this portal.",
          )}
        </p>
        <PlaceSelector />
      </>
    );
  if (result.type === "detail") return <Detail />;
  if (result.type === "failure") return <Failure />;
  const page = params.page ?? "start";
  if (page === "konto") return <AccountPage />;
  if (page === "suche") return <SearchPage />;
  if (["karte", "orte"].includes(page)) return <MapPage />;
  return page === "start" ? <Home /> : <Directory />;
}

function SearchPage() {
  const { params, t, result } = usePortal();
  return (
    <>
      <h1>{t("Leistung suchen", "Find a service")}</h1>
      <Search />
      <LocalHint />
      {result.type === "results" ? (
        <>
          <h2>
            <output>
              {result.list.total} {t("Treffer für", "results for")} „{recall(params.ref)}“
            </output>
          </h2>
          {result.list.items.length > 0 && <Rows items={result.list.items} />}
          {!result.list.items.length && result.list.received > 0 && (
            <p>
              {t(
                "Alle Treffer dieser Seite wurden bereits angezeigt.",
                "All results on this page have already been shown.",
              )}
            </p>
          )}
          {!result.list.items.length && !result.list.received && (
            <>
              <p>
                {t(
                  "Ändern Sie den Suchbegriff oder wählen Sie einen anderen Ort.",
                  "Change the search term or location.",
                )}
              </p>
              <Go to={{ page: "az" }}>{t("Leistungen von A-Z", "Services A–Z")}</Go>
            </>
          )}
          <Pagination />
        </>
      ) : (
        result.type === "page" &&
        result.catalog.items.length > 0 && (
          <>
            <h2>{t("Vorschläge", "Suggestions")}</h2>
            <Rows items={result.catalog.items.slice(0, 5)} />
          </>
        )
      )}
    </>
  );
}

function Pagination() {
  const { result, t, params } = usePortal();
  if (result.type !== "results") return null;
  const { offset, total, received } = result.list;
  if (!offset && received >= total) return null;
  const prev = offset - 20;
  return (
    <nav className="pagination" aria-label={t("Ergebnisseiten", "Result pages")}>
      {offset > 0 && (
        <Go to={{ ...params, offset: prev > 0 ? String(prev) : undefined }}>
          {t("Zurück", "Previous")}
        </Go>
      )}
      <span>
        {t("Seite", "Page")} {Math.floor(offset / 20) + 1}
      </span>
      {received > 0 && offset + received < total && (
        <Go to={{ ...params, offset: String(offset + received) }}>{t("Weiter", "Next")}</Go>
      )}
    </nav>
  );
}
