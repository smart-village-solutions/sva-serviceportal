import { usePortalSettings } from "./portal-settings";

export function MapCredit() {
  const { t, view } = usePortalSettings();
  const credit = view.geography.geometry?.credit;
  if (!credit) return null;
  return (
    <small className="map-credit">
      © <a href={credit.url}>{credit.owner}</a> {credit.year} ·{" "}
      <a href={credit.licenseUrl}>{credit.license}</a>
      {credit.changed && <> · {t("Kartografisch aufbereitet", "Adapted for map display")}</>}
      {credit.sources && (
        <>
          {" "}
          ·{" "}
          <a href={credit.sources}>
            {t("Datenquellen", "Data sources")}
            {credit.sources.toLowerCase().endsWith(".pdf") ? " (PDF)" : ""}
          </a>
        </>
      )}
    </small>
  );
}
