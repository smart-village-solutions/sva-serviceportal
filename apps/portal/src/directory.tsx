import { HelpPage } from "./help-page";
import { Go, Rows, usePortal } from "./navigation";
import { OfficeDirectory } from "./office-directory";
import { TopicsPage } from "./topics-page";

function Info() {
  const { t, params } = usePortal();
  if (params.page === "hilfe") return <HelpPage />;
  if (params.page === "behoerden") return <OfficeDirectory />;
  return (
    <>
      <h1>
        {params.page === "impressum"
          ? t("Impressum", "Legal notice")
          : params.page === "datenschutz"
            ? t("Datenschutz", "Privacy")
            : t("Barrierefreiheit", "Accessibility")}
      </h1>
      <p>
        {t(
          "Diese lokale Vorschau enthält noch keine freigegebenen Angaben für den Betrieb. Bitte verwenden Sie nur Beispieldaten.",
          "This local preview has no published information for production use. Please use sample data only.",
        )}
      </p>
      <Go>{t("Zur Startseite", "Home")}</Go>
    </>
  );
}
export function LocalHint() {
  const { area, view, t } = usePortal();
  return view.presentation.features.location && area === view.defaultAreaId ? (
    <p>
      {t(
        "Manche Leistungen erscheinen erst, wenn Sie oben eine Stadt oder Gemeinde wählen.",
        "Some services only appear after you choose a town or municipality above.",
      )}
    </p>
  ) : null;
}
function Alphabet({
  page,
  letters,
  selected,
}: {
  page: "az" | "start";
  letters: string[];
  selected?: string;
}) {
  const { t } = usePortal();
  const title = t("Leistungen von A-Z", "Services A–Z");

  return (
    <>
      {page === "az" && <h1>{title}</h1>}
      <section className="info stack">
        {page === "start" && <h2>{title}</h2>}
        <LocalHint />
        <nav aria-label={title} className="letters">
          {[..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].map((letter) =>
            letters.includes(letter) ? (
              <Go
                key={letter}
                to={{ page: "az", letter }}
                className={letter === selected ? "current" : undefined}
              >
                {letter}
              </Go>
            ) : (
              <span key={letter}>{letter}</span>
            ),
          )}
        </nav>
        {(page === "start" || selected) && (
          <Go to={{ page: "az" }}>{t("Alle Leistungen anzeigen", "View all services")}</Go>
        )}
      </section>
    </>
  );
}

export function PendingCatalog({ letter }: { letter?: string }) {
  const { result, t } = usePortal();
  const letters =
    result.type === "page" ? result.catalog.letters : [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
  return (
    <>
      <Alphabet page="az" letters={letters} selected={letter} />
      <div role="status" className="catalog-status">
        {letter
          ? t(
              `Leistungen mit ${letter} werden geladen …`,
              `Loading services starting with ${letter}…`,
            )
          : t("Leistungen werden geladen …", "Loading services…")}
      </div>
      <div className="rows catalog-skeleton" aria-hidden="true">
        {["short", "long", "medium", "wide-line", "brief"].map((width) => (
          <div key={width} className="row" />
        ))}
      </div>
    </>
  );
}
export function Directory() {
  const { params, t, result } = usePortal();
  if (result.type !== "page") return null;
  const { page = "start" } = params;
  if (page === "privat" || page === "unternehmen") return <TopicsPage />;
  if (page !== "start" && page !== "az") return <Info />;
  const { items, letters, total, offset } = result.catalog;
  return (
    <>
      <Alphabet page={page} letters={letters} selected={params.letter} />
      {page === "az" && (
        <>
          {items.length ? (
            <>
              <Rows items={items} />
              {total > 20 && (
                <nav className="pagination" aria-label={t("Katalogseiten", "Catalogue pages")}>
                  {offset > 0 && (
                    <Go to={{ ...params, offset: offset > 20 ? String(offset - 20) : undefined }}>
                      {t("Zurück", "Previous")}
                    </Go>
                  )}
                  <span>
                    {t("Seite", "Page")} {offset / 20 + 1} / {Math.ceil(total / 20)}
                  </span>
                  {offset + 20 < total && (
                    <Go to={{ ...params, offset: String(offset + 20) }}>{t("Weiter", "Next")}</Go>
                  )}
                </nav>
              )}
            </>
          ) : (
            <p>{t("Keine passenden Einträge.", "No matching entries.")}</p>
          )}
          {result.view.presentation.features.location && (
            <section className="info stack">
              <h2>{t("Weitere örtliche Leistungen", "More local services")}</h2>
              <Go to={{ page: "orte" }}>{t("Ort wählen", "Choose location")}</Go>
            </section>
          )}
        </>
      )}
    </>
  );
}
