import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Detail } from "./detail";
import { Directory, LocalHint } from "./directory";
import { MapPage } from "./map-page";
import { Button, Go, PlaceSelector, Rows, usePortal } from "./navigation";
import { findInitials, recall, remember } from "./research";
import { Retry } from "./retry";

function Suggestions({ text }: { text: string }) {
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
          const text = String(new FormData(e.currentTarget).get("q")).trim();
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
      {visible("help") && (
        <Go to={{ page: "hilfe" }}>{t("Hilfe und Kontakt", "Help and contact")}</Go>
      )}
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
          <img
            className="hero-landscape"
            src={config.hero}
            alt=""
            width="1792"
            height="768"
            fetchPriority="high"
          />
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
      {visible("az") && <Directory />}
      {visible("topics") && (
        <div className="pair">
          <section className="panel stack">
            <h2>{t("Für Bürgerinnen und Bürger", "For residents")}</h2>
            <p>{t("Familie, Wohnen und Mobilität", "Family, housing and transport")}</p>
            <Go to={{ page: "privat" }}>{t("Lebenslagen ansehen", "Browse life events")}</Go>
          </section>
          <section className="panel stack">
            <h2>{t("Für Unternehmen", "For businesses")}</h2>
            <p>
              {t(
                "Gründung, Betrieb und Genehmigungen",
                "Starting a business, operations and permits",
              )}
            </p>
            <Go to={{ page: "unternehmen" }}>
              {t("Unternehmenslagen ansehen", "Browse business topics")}
            </Go>
          </section>
        </div>
      )}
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
          <div role="status">
            <h2>
              {result.list.total} {t("Treffer für", "results for")} „{recall(params.ref)}“
            </h2>
          </div>
          {result.list.items.length ? (
            <Rows items={result.list.items} />
          ) : result.list.received ? (
            <p>
              {t(
                "Alle Treffer dieser Seite wurden bereits angezeigt.",
                "All results on this page have already been shown.",
              )}
            </p>
          ) : (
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
