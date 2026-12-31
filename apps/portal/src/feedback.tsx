import { MessageSquareWarning } from "lucide-react";
import { mailRecipient } from "./mail-recipient";
import { usePageResource, usePageResult } from "./page-result";

import { Shortcut } from "./shortcuts";

export function EmergencyNotice() {
  const { t } = usePageResult();
  return (
    <div className="info stack">
      <p>
        {t(
          "Ein externer Zugang ist vorübergehend deaktiviert. Bitte nutzen Sie die verfügbaren Kontaktdaten oder wenden Sie sich an die allgemeine Hilfe.",
          "An external link is temporarily disabled. Please use the available contact details or contact the help desk.",
        )}
      </p>
      <Shortcut page="hilfe" />
    </div>
  );
}

export function Feedback() {
  const { t, area, view } = usePageResult();
  const resource = usePageResource();
  const email = view.feedback?.email;
  if (!email || !resource) return null;
  const { target, url } = resource;
  const heading = t("Fehler melden", "Report a problem");
  const subject = `${heading} · ${target.id}`;
  const kind = resource.kind === "office" ? t("Behörde", "Office") : t("Leistung", "Service");
  const body = [
    t("Was ist falsch oder fehlt?", "What is incorrect or missing?"),
    "",
    "",
    `${kind} · ${target.name} (${target.id})`,
    `${t("Ort", "Location")} · ${view.areas[area]} (${area})`,
    url,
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
