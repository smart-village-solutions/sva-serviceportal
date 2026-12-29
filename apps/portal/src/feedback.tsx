import { MessageSquareWarning } from "lucide-react";
import { mailRecipient } from "./mail-recipient";
import { Go, usePortal } from "./navigation";
import { publicPath } from "./public-path";

export function EmergencyNotice() {
  const { t } = usePortal();
  return (
    <div className="info stack">
      <p>
        {t(
          "Ein externer Zugang ist vorübergehend deaktiviert. Bitte nutzen Sie die verfügbaren Kontaktdaten oder wenden Sie sich an die allgemeine Hilfe.",
          "An external link is temporarily disabled. Please use the available contact details or contact the help desk.",
        )}
      </p>
      <Go to={{ page: "hilfe" }}>{t("Hilfe und Kontakt", "Help and contact")}</Go>
    </div>
  );
}

export function Feedback() {
  const { result, t, area, params, view } = usePortal();
  const office = result.type === "page" ? result.officeDirectory?.officeDetail : null;
  const target = result.type === "detail" ? result : office;
  const email = view.feedback?.email;
  if (!email || !target) return null;
  const lang = params.lang;
  const path = office
    ? publicPath(view, { area, lang, page: "behoerden", office: office.id })
    : publicPath(view, { area, lang, service: target.id }, target.name);
  const heading = t("Fehler melden", "Report a problem");
  const subject = `${heading} · ${target.id}`;
  const kind = office ? t("Behörde", "Office") : t("Leistung", "Service");
  const body = [
    t("Was ist falsch oder fehlt?", "What is incorrect or missing?"),
    "",
    "",
    `${kind} · ${target.name} (${target.id})`,
    `${t("Ort", "Location")} · ${view.areas[area]} (${area})`,
    result.origin + path,
  ].join("\r\n");
  const recipient = mailRecipient(email);
  return (
    <a
      className="row"
      data-feedback=""
      href={`mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`}
    >
      <span className="with-icon">
        <MessageSquareWarning aria-hidden="true" size={18} />
        {heading}
      </span>
    </a>
  );
}
