import { Printer } from "lucide-react";
import { usePageResult } from "./page-result";
import "./print.css";

export function PrintService() {
  const { area, lang, view, t } = usePageResult();
  const general = area === view.defaultAreaId;
  const name = (general && view.presentation.region?.[lang]) || view.areas[area];
  return (
    <>
      <div className="service-share">
        <button className="dismiss" type="button" onClick={() => window.print()}>
          <Printer aria-hidden="true" size={18} />
          {t("Drucken", "Print")}
        </button>
      </div>
      <p className="print-region">
        {view.localized.name[lang]} · {general ? t("Gebiet", "Region") : t("Ort", "Location")}:{" "}
        {name}
      </p>
    </>
  );
}
