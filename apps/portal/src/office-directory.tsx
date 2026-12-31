import { Building2, MapPin } from "lucide-react";
import { Remember } from "./account";
import { OfficeRows } from "./detail";
import { Feedback } from "./feedback";
import { Go } from "./navigation";
import { usePageResult } from "./page-result";
import type { PageResult, Params } from "./portal-result";
import { Shortcut } from "./shortcuts";
import "./office-directory.css";

function OfficeAlphabet({ letters }: Readonly<{ letters: string[] }>) {
  const { t, params } = usePageResult();
  return (
    <section className="info stack">
      <nav aria-label={t("Behörden A–Z", "Offices A–Z")} className="letters">
        {Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZ", (key) => {
          if (!letters.includes(key)) return <span key={key}>{key}</span>;
          const selected = params.letter === key;
          return (
            <Go
              key={key}
              to={{ page: "behoerden", letter: key }}
              className={selected ? "current" : undefined}
              label={
                selected ? t(`Buchstabe ${key} ausgewählt`, `Letter ${key} selected`) : undefined
              }
            >
              {key}
            </Go>
          );
        })}
      </nav>
      {params.letter && (
        <Go to={{ page: "behoerden" }}>{t("Alle Stellen anzeigen", "Show all offices")}</Go>
      )}
    </section>
  );
}

function Pages({ offset, total }: Readonly<{ offset: number; total: number }>) {
  const { t, params } = usePageResult();
  if (total <= 20) return null;
  const target = (start: number) => ({
    page: "behoerden" as const,
    letter: params.letter,
    offset: start ? String(start) : undefined,
  });
  return (
    <nav
      className="pagination"
      aria-label={t("Seiten im Behördenverzeichnis", "Office directory pages")}
    >
      {offset > 0 && <Go to={target(offset - 20)}>{t("Zurück", "Previous")}</Go>}
      <span>
        {t("Seite", "Page")} {offset / 20 + 1} / {Math.ceil(total / 20)}
      </span>
      {offset + 20 < total && <Go to={target(offset + 20)}>{t("Weiter", "Next")}</Go>}
    </nav>
  );
}

export function OfficeDirectory() {
  const { result, t, params, area } = usePageResult();
  if (result.type !== "page" || !result.officeDirectory) return null;
  const { officeDetail, officeMissing, officeOffset } = result.officeDirectory;
  const title = t("Behörden und Einrichtungen", "Offices and institutions");
  const back = {
    page: "behoerden" as const,
    offset: officeOffset ? String(officeOffset) : undefined,
    letter: params.letter,
  };
  return (
    <>
      <h1>{title}</h1>
      <div className="stack office-intro">
        <p>
          {t(
            "Hier finden Sie Stellen mit einem Standort im ausgewählten Gebiet. Welche Stelle für Ihr Anliegen zuständig ist, erfahren Sie in der jeweiligen Leistungsbeschreibung.",
            "These offices have a location in the selected area. Check the service description to find the office responsible for your request.",
          )}
        </p>
        <Shortcut page="suche" />
      </div>
      {officeDetail || officeMissing ? (
        <>
          <Go to={back}>{t("Zurück zum Behördenverzeichnis", "Back to the office directory")}</Go>
          {officeDetail ? (
            <section className="info stack">
              <h2 className="with-icon">
                <Building2 aria-hidden="true" />
                {t("Kontakt und Standort", "Contact and location")}
              </h2>
              {officeDetail.parent && (
                <p>
                  {t("Übergeordnete Stelle", "Parent office")} ·{" "}
                  <Go to={{ ...back, office: officeDetail.parent.id }}>
                    <span lang="de">{officeDetail.parent.name}</span>
                  </Go>
                </p>
              )}
              <Remember
                item={{ kind: "office", area, id: officeDetail.id, name: officeDetail.name }}
              />
              <OfficeRows offices={[officeDetail]} />
              <Feedback />
            </section>
          ) : (
            <p role="alert">
              {t(
                "Diese Stelle ist für das ausgewählte Gebiet nicht im Verzeichnis aufgeführt.",
                "This office is not listed for the selected area.",
              )}
            </p>
          )}
        </>
      ) : (
        <OfficeList directory={result.officeDirectory} back={back} />
      )}
    </>
  );
}

function OfficeList({
  directory,
  back,
}: Readonly<{
  directory: NonNullable<PageResult["officeDirectory"]>;
  back: Params;
}>) {
  const { t, view, area } = usePageResult();
  const { officeLetters, officeTotal, officeItems, officeOffset } = directory;
  return (
    <>
      <OfficeAlphabet letters={officeLetters} />
      <h2 className="with-icon">
        <MapPin aria-hidden="true" />
        <span>
          <span lang="de">{view.areas[area]}</span> · {officeTotal}{" "}
          {officeTotal === 1 ? t("Eintrag", "entry") : t("Einträge", "entries")}
        </span>
      </h2>
      {officeItems.length ? (
        <ul className="rows office-list">
          {officeItems.map((item) => (
            <li key={item.id}>
              <Go className="row" to={{ ...back, office: item.id }}>
                <span lang="de">
                  {item.name}
                  {item.placename && <small>{item.placename}</small>}
                  {item.duplicate && <small>BUS-ID {item.id}</small>}
                </span>
              </Go>
            </li>
          ))}
        </ul>
      ) : (
        <div className="info stack">
          <p>
            {t(
              "Für diese Auswahl sind keine Stellen verzeichnet.",
              "No offices are listed for this selection.",
            )}
          </p>
          <Go to={{ page: "orte" }}>{t("Ort wählen", "Choose location")}</Go>
        </div>
      )}
      <Pages offset={officeOffset} total={officeTotal} />
    </>
  );
}
