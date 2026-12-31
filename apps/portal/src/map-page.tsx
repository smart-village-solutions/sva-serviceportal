import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useAreaSelection } from "./area-selection";
import { MapCredit } from "./map-credit";
import { Go } from "./navigation";
import type { PortalView } from "./portal-result";

type Town = NonNullable<PortalView["geography"]["geometry"]>["shapes"][number];
function MunicipalMap({
  towns,
  selected,
  highlight,
  setHighlight,
}: Readonly<{
  towns: Town[];
  selected: string;
  highlight: string;
  setHighlight: (id: string) => void;
}>) {
  const { t, params, view, lang } = useAreaSelection();
  const { geometry } = view.geography;
  if (!geometry) return null;
  const focus = towns.find((x) => x.id === (highlight || selected));
  return (
    <section className="map-panel stack">
      <h2>{focus?.name ?? view.localized.header[lang]}</h2>
      <svg
        className="municipal-map"
        viewBox={geometry.viewBox.join(" ")}
        aria-label={t("Gemeindegebiete", "Municipal areas")}
      >
        {towns.map(({ id, cx, cy, name, path }, i) => (
          <a
            key={id}
            className="pin"
            href={`/?area=${id}${params.lang ? "&lang=en" : ""}`}
            aria-label={`${i + 1} · ${name}`}
            aria-current={selected === id ? "location" : undefined}
            data-highlight={highlight === id || undefined}
            onMouseEnter={() => setHighlight(id)}
            onMouseLeave={() => setHighlight("")}
            onFocus={() => setHighlight(id)}
            onBlur={() => setHighlight("")}
          >
            <title>{name}</title>
            <g>
              <path d={path} fillRule="evenodd" />
              <circle cx={cx} cy={cy} r="15" />
              <text x={cx} y={cy} dy=".35em" textAnchor="middle">
                {i + 1}
              </text>
            </g>
          </a>
        ))}
      </svg>
      <p>
        {t(
          "Wählen Sie eine Gemeindefläche oder den passenden Eintrag in der Liste.",
          "Select a municipality on the map or choose an entry from the list.",
        )}
      </p>
      <MapCredit />
    </section>
  );
}
type Entry = [string, string];
function Locations({ entries, selected }: Readonly<{ entries: Entry[]; selected: string }>) {
  return (
    <div className="location-list" lang="de">
      {entries.map(([area, name]) => (
        <Go key={area} to={{ area }} className={area === selected ? "selected" : undefined}>
          {name}
        </Go>
      ))}
    </div>
  );
}
function locationEntries(view: PortalView) {
  return Object.entries(view.areas)
    .filter(([id]) => id !== view.defaultAreaId)
    .sort((a, b) => a[1].localeCompare(b[1], "de"));
}
export function MapPage() {
  const { view, area, params, t } = useAreaSelection();

  const entries = locationEntries(view);
  const towns = view.geography.geometry?.shapes ?? [];
  const map = params.page === "karte" && towns.length > 0;

  return (
    <>
      <h1>
        {map
          ? t("Ort auf der Karte wählen", "Choose a location on the map")
          : t("Ort wählen", "Choose location")}
      </h1>
      <p>
        {t(
          "Wählen Sie den Ort, auf den sich Ihr Anliegen bezieht. Bei einem Gewerbe ist das zum Beispiel die Betriebsstätte.",
          "Choose the relevant location, for example the place of business.",
        )}
      </p>
      {towns.length > 0 ? (
        <Municipalities towns={towns} entries={entries} map={map} />
      ) : (
        <>
          <p>
            {t(
              "Für dieses Gebiet ist keine Übersichtskarte hinterlegt. Sie können den Ort direkt auswählen.",
              "No overview map is available for this area. Select a location directly.",
            )}
          </p>
          <Locations
            entries={
              entries.length
                ? entries
                : [[view.defaultAreaId, view.areas[view.defaultAreaId] ?? view.name]]
            }
            selected={area}
          />
        </>
      )}
      {entries.length > 0 && view.locationPolicy !== "before-search" && (
        <Go to={{ area: view.defaultAreaId }}>
          {t("Ohne Ortsauswahl fortfahren", "Continue without a location")}
        </Go>
      )}
    </>
  );
}

function OtherLocations({ entries }: Readonly<{ entries: [string, string][] }>) {
  const { area, t } = useAreaSelection();
  const offices = entries.filter(([, name]) => name.startsWith("Amt "));
  const villages = entries.filter(([, name]) => !name.startsWith("Amt "));
  return (
    <>
      {" "}
      {offices.length > 0 && (
        <section className="stack">
          <h2>{t("Ämter", "Administrative associations")}</h2>
          <Locations entries={offices} selected={area} />
        </section>
      )}
      {villages.length > 0 && (
        <section className="stack">
          <h2>{t("Weitere Orte und Ortsteile", "Other locations and districts")}</h2>
          <Locations entries={villages} selected={area} />
        </section>
      )}
    </>
  );
}
function Municipalities({
  towns,
  entries,
  map,
}: Readonly<{
  towns: Town[];
  entries: [string, string][];
  map: boolean;
}>) {
  const { view, area, params, t } = useAreaSelection();
  const [highlight, setHighlight] = useState("");
  function townClass(id: string) {
    if (highlight === id) return "highlight";
    return selected === id ? "selected" : undefined;
  }
  const rest = entries.filter(([id]) => !towns.some((s) => s.id === id));

  const selected = towns.some((s) => s.id === area) ? area : (view.areaParents[area] ?? "");
  return (
    <>
      <div className={map ? "map-layout" : undefined}>
        {map && (
          <MunicipalMap
            towns={towns}
            selected={selected}
            highlight={highlight}
            setHighlight={setHighlight}
          />
        )}
        <section className="info stack">
          <h2>{t("Städte und Gemeinden", "Towns and municipalities")}</h2>
          <div className="town-list" lang="de">
            {towns.map(({ id, name }, i) => (
              <Link
                to="/"
                search={{ area: id, lang: params.lang }}
                key={id}
                onMouseEnter={() => setHighlight(id)}
                onMouseLeave={() => setHighlight("")}
                onFocus={() => setHighlight(id)}
                onBlur={() => setHighlight("")}
                className={townClass(id)}
              >
                {map && <span aria-hidden="true">{i + 1}</span>}
                {name}
              </Link>
            ))}
          </div>
        </section>
      </div>

      <OtherLocations entries={rest} />
    </>
  );
}
