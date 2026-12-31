import {
  Accessibility,
  ArrowDown,
  Building2,
  CircleHelp,
  FileText,
  Info,
  Mail,
  MapPin,
  MessageSquare,
  Monitor,
  Phone,
  Search,
} from "lucide-react";
import { useEffect } from "react";
import { groups } from "./help-text";
import { mailRecipient } from "./mail-recipient";
import { Go } from "./navigation";
import { usePortalSettings } from "./portal-settings";
import { Shortcut } from "./shortcuts";
import "./help.css";

function JumpLinks() {
  const { t } = usePortalSettings();
  const entries = [
    [
      "leistungen",
      Search,
      t("Leistung finden", "Find a service"),
      t("Ich finde die gesuchte Verwaltungsleistung nicht.", "I cannot find the service I need."),
    ],
    [
      "ort",
      MapPin,
      t("Zuständige Stelle finden", "Find the right office"),
      t(
        "Ich weiß nicht, an welche Behörde ich mich wenden muss.",
        "I am unsure which office to contact.",
      ),
    ],
    [
      "antraege",
      Monitor,
      t("Online-Antrag stellen", "Apply online"),
      t(
        "Ich habe Fragen zu einem Antrag oder einem Onlinedienst.",
        "I have questions about an application or online service.",
      ),
    ],
    [
      "kontakt",
      MessageSquare,
      t("Kontakt aufnehmen", "Get in touch"),
      t(
        "Ich möchte persönlich mit jemandem sprechen oder einen Fehler melden.",
        "I want to speak to someone or report a problem.",
      ),
    ],
  ] as const;
  return (
    <nav className="help-jumps" aria-label={t("Ich brauche Hilfe bei …", "I need help with …")}>
      {entries.map(([id, Icon, label, text]) => (
        <a href={`#${id}`} key={id}>
          <Icon aria-hidden="true" />
          <strong>{label}</strong>
          <span>{text}</span>
          <ArrowDown size={18} aria-hidden="true" />
        </a>
      ))}
    </nav>
  );
}

function Places() {
  const { t } = usePortalSettings();
  const rows = [
    [
      t("Personalausweis oder Reisepass", "ID card or passport"),
      t("Ihren Wohnort", "Where you live"),
    ],
    [
      t("Anmeldung nach einem Umzug", "Registering after moving"),
      t("Ihren neuen Wohnort", "Your new place of residence"),
    ],
    [
      t("Wohngeld", "Housing benefit"),
      t("Den Ort der betreffenden Wohnung", "Where the home is located"),
    ],
    [
      t("Bauvorhaben", "Building project"),
      t("Den Ort des Grundstücks", "Where the plot is located"),
    ],
    [
      t("Gewerbeanmeldung", "Business registration"),
      t("Den Ort der Betriebsstätte", "Where the business operates"),
    ],
    [
      t("Sondernutzung einer Straße", "Special use of a road"),
      t("Den Ort, an dem sich die betreffende Straße befindet", "Where the road is located"),
    ],
  ];
  return (
    <>
      <table>
        <thead>
          <tr>
            <th scope="col">{t("Ihr Anliegen", "Your request")}</th>
            <th scope="col">{t("Welchen Ort Sie auswählen sollten", "Location to select")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([task, place]) => (
            <tr key={task}>
              <th scope="row">{task}</th>
              <td>{place}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        {t(
          "Bei einzelnen Leistungen können andere Zuständigkeitsregeln gelten. Beachten Sie deshalb auch die Hinweise in der jeweiligen Leistungsbeschreibung.",
          "Different rules may apply to some services. Check the guidance in the service description.",
        )}
      </p>
    </>
  );
}

function Settings() {
  const { t, displayDialog, view } = usePortalSettings();
  return (
    <>
      <p>
        {view.presentation.features.theme
          ? t(
              "Sie können die Schrift vergrößern, den Kontrast erhöhen, den Dunkelmodus aktivieren, Links unterstreichen und Bewegungen reduzieren.",
              "You can enlarge text, increase contrast, enable dark mode, underline links and reduce motion.",
            )
          : t(
              "Sie können die Schrift vergrößern, den Kontrast erhöhen, Links unterstreichen und Bewegungen reduzieren.",
              "You can enlarge text, increase contrast, underline links and reduce motion.",
            )}
      </p>
      <p>
        {t(
          "Mit „Zurücksetzen“ stellen Sie die ursprünglichen Einstellungen wieder her.",
          "Select “Restore defaults” to return to the original settings.",
        )}
      </p>
      <button
        type="button"
        className="kern-btn kern-btn--primary"
        aria-haspopup="dialog"
        onClick={() => displayDialog.current?.showModal()}
      >
        <span className="kern-label">
          {t("Barrierefreiheitseinstellungen öffnen", "Open accessibility settings")}
        </span>
      </button>
    </>
  );
}
function ContactLink({
  children,
  feedback = false,
}: Readonly<{ children: string; feedback?: boolean }>) {
  const { view } = usePortalSettings();
  const { email } = view.helpContact;
  if (feedback && view.feedback?.email)
    return (
      <a data-feedback="" href={`mailto:${mailRecipient(view.feedback.email)}`}>
        {children}
      </a>
    );
  const href = view.footerLinks.contact ?? (email ? `mailto:${email}` : "#kontakt");
  return <a href={href}>{children}</a>;
}
function More({ id }: Readonly<{ id: string }>) {
  const { t } = usePortalSettings();
  switch (id) {
    case "suche":
      return (
        <div className="help-links">
          <Shortcut page="suche" />
          <Go to={{ page: "az" }}>{t("Leistungen A–Z", "Services A–Z")}</Go>
        </div>
      );
    case "keine-treffer":
      return <a href="#kontakt">{t("Persönliche Unterstützung", "Personal assistance")}</a>;
    case "unternehmen":
      return <Go to={{ page: "unternehmen" }}>{t("Für Unternehmen", "For businesses")}</Go>;
    case "ortsbeispiele":
      return <Places />;
    case "ort-wechseln":
      return (
        <div className="help-links">
          <Go to={{ page: "karte" }}>
            {t("Ort auf der Karte auswählen", "Choose a location on the map")}
          </Go>
          <Go to={{ page: "orte" }}>{t("Alle Orte anzeigen", "View all locations")}</Go>
        </div>
      );
    case "keine-stelle":
      return (
        <>
          <p>
            {t(
              "Wenden Sie sich in diesem Fall an Ihre Stadt-, Gemeinde- oder Amtsverwaltung oder an die folgende Ansprechstelle.",
              "Contact your local administration or use the following contact option.",
            )}
          </p>
          <a href="#kontakt">{t("Persönliche Unterstützung", "Personal assistance")}</a>
        </>
      );
    case "online-problem":
      return <a href="#fehler-melden">{t("Fehler melden", "Report a problem")}</a>;
    default:
      return <SupportLinks id={id} />;
  }
}
function SupportLinks({ id }: Readonly<{ id: string }>) {
  const { t, view } = usePortalSettings();
  const links = view.footerLinks;
  switch (id) {
    case "einstellungen":
      return <Settings />;
    case "barriere-melden":
      return (
        <div className="help-links">
          <ContactLink>{t("Barriere melden", "Report an accessibility issue")}</ContactLink>
          {links.accessibility && (
            <a href={links.accessibility}>
              {t("Erklärung zur Barrierefreiheit", "Accessibility statement")}
            </a>
          )}
        </div>
      );
    case "datenschutz":
      return (
        <div className="help-links">
          {links.privacy && <a href={links.privacy}>{t("Datenschutz", "Privacy")}</a>}
          {links.imprint && <a href={links.imprint}>{t("Impressum", "Legal notice")}</a>}
        </div>
      );
    default:
      return null;
  }
}

function useQuestions() {
  const {
    view: {
      presentation: { faq, languages, features },
    },
  } = usePortalSettings();
  const hidden = new Set<string>();
  if (!features.location)
    for (const key of ["ortsbeispiele", "ort-wechseln", "ortsbezug"]) hidden.add(key);
  if (!features.theme) hidden.add("farbmodus");
  if (!languages.includes("en")) hidden.add("sprache");
  const result = groups.map((group) => ({
    ...group,
    questions: group.questions.filter(([key]) => !hidden.has(key)),
  }));
  if (faq.length)
    result.unshift({
      id: "lokale-fragen",
      title: ["Häufige Fragen vor Ort", "Local questions"],
      questions: faq.map(({ id, question, answer }) => [
        `lokal-${id}`,
        [question.de, question.en],
        [answer.de, answer.en],
      ]),
    });
  return result;
}

const icons: Record<string, typeof Search> = {
  leistungen: Search,
  ort: MapPin,
  antraege: FileText,
  darstellung: Accessibility,
  portal: Info,
};

function useQuestionAnchor() {
  useEffect(() => {
    function reveal() {
      const target = document.getElementById(window.location.hash.slice(1));
      if (target instanceof HTMLDetailsElement && target.classList.contains("help-question")) {
        target.open = true;
        target.scrollIntoView();
      }
    }
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => window.removeEventListener("hashchange", reveal);
  }, []);
}
function HelpQuestions() {
  const { t, view, lang } = usePortalSettings();
  const visible = useQuestions();

  useQuestionAnchor();
  return (
    <div className="help-faq">
      {visible.map(({ id, title, questions }) => {
        const Icon = icons[id] ?? CircleHelp;
        return (
          <section key={id} aria-labelledby={id}>
            <h2 tabIndex={-1} id={id} className="with-icon">
              <Icon aria-hidden="true" />
              {t(...title)}
            </h2>
            {questions.map(([key, label, ...paragraphs]) => (
              <details id={key} className="help-question" key={key}>
                <summary>
                  {key === "angebot"
                    ? t(
                        `Was bietet das ${view.localized.name.de}?`,
                        `What does the ${view.localized.name.en} offer?`,
                      )
                    : t(...label)}
                </summary>
                <div className="stack">
                  {key === "angebot" && (
                    <p>
                      {t(
                        "Das " +
                          view.localized.name.de +
                          " ist der zentrale Einstieg zu den Verwaltungsleistungen für Bürgerinnen und Bürger sowie Unternehmen.",
                        "The " +
                          view.localized.name[lang] +
                          " helps residents and businesses find public services.",
                      )}
                    </p>
                  )}
                  {paragraphs.map((text) => (
                    <p key={text[0]}>{t(...text)}</p>
                  ))}
                  <More id={key} />
                  <a
                    className="help-anchor"
                    href={`#${key}`}
                    aria-label={`${t("Direktlink zur Frage", "Link to question")} – ${t(...label)}`}
                  >
                    {t("Direktlink zur Frage", "Link to question")}
                  </a>
                </div>
              </details>
            ))}
          </section>
        );
      })}
    </div>
  );
}

function LocalContact() {
  const { t, view, lang } = usePortalSettings();
  const { phone, email } = view.helpContact;
  const links = view.footerLinks;
  return (
    <>
      {" "}
      <h3>{t("Sie wissen nicht, an wen Sie sich wenden sollen?", "Not sure who to contact?")}</h3>
      {phone || email || links.contact ? (
        <>
          <strong>{view.localized.header[lang]}</strong>
          {phone && (
            <a href={`tel:${phone.replace(/[ ()-]/g, "")}`}>
              <Phone size={18} aria-hidden="true" />
              {phone}
            </a>
          )}
          {email && (
            <a href={`mailto:${email}`}>
              <Mail size={18} aria-hidden="true" />
              {email}
            </a>
          )}
          {links.homepage && <a href={links.homepage}>{new URL(links.homepage).hostname}</a>}
          {links.contact && (
            <a href={links.contact}>
              {t("Weitere Kontaktmöglichkeiten", "More ways to get in touch")}
            </a>
          )}
        </>
      ) : (
        <p>
          {t(
            "Wenden Sie sich an Ihre Stadt- oder Gemeindeverwaltung.",
            "Contact your local administration.",
          )}
        </p>
      )}
    </>
  );
}
function TechnicalSupport() {
  const { t } = usePortalSettings();
  return (
    <section className="panel stack">
      <h3>
        {t(
          "Sie haben ein technisches Problem mit dem Serviceportal?",
          "Having technical problems with the portal?",
        )}
      </h3>
      <p>
        {t(
          "Wenn eine Seite nicht geladen wird, eine Funktion nicht reagiert oder Inhalte fehlerhaft dargestellt werden, teilen Sie uns dies bitte mit.",
          "Please let us know if a page fails to load, a feature stops responding or content is displayed incorrectly.",
        )}
      </p>
      <p>
        {t(
          "Beschreiben Sie möglichst genau, was Sie tun wollten und an welcher Stelle das Problem aufgetreten ist.",
          "Describe what you were trying to do and when the problem occurred.",
        )}
      </p>
      <ContactLink feedback>
        {t("Technisches Problem melden", "Report a technical problem")}
      </ContactLink>
    </section>
  );
}
function Support() {
  const { t } = usePortalSettings();
  return (
    <aside aria-labelledby="kontakt" className="help-support stack">
      <section className="info stack">
        <h2 id="kontakt" tabIndex={-1} className="with-icon">
          <Building2 aria-hidden="true" />
          {t("Persönliche Unterstützung", "Personal assistance")}
        </h2>

        <LocalContact />
        <h3>
          {t(
            "Sie haben eine Frage zu einer Verwaltungsleistung?",
            "Have a question about a service?",
          )}
        </h3>
        <p>
          {t(
            "Die zuständige Behörde kann Ihnen am besten Auskunft zu Ihrem persönlichen Anliegen geben.",
            "The responsible office is best placed to answer questions about your case.",
          )}
        </p>
        <p>
          {t(
            "Öffnen Sie die entsprechende Leistungsbeschreibung und wählen Sie Ihren Ort aus. Im Bereich „Zuständige Stelle“ finden Sie die verfügbaren Kontaktdaten und Sprechzeiten.",
            "Open the service description and choose your location. See “Responsible office” for contact details and opening hours, where available.",
          )}
        </p>
        <Shortcut page="suche" />
      </section>

      <TechnicalSupport />
      <Report />
    </aside>
  );
}
function Report() {
  const { t } = usePortalSettings();
  return (
    <section className="panel stack">
      <h2 id="fehler-melden" tabIndex={-1}>
        {t("Fehler melden", "Report a problem")}
      </h2>
      <p>
        {t(
          "Ihre Hinweise helfen uns, das Serviceportal und die bereitgestellten Informationen zu verbessern.",
          "Your feedback helps us improve the portal and its information.",
        )}
      </p>
      <p>{t("Bitte informieren Sie uns beispielsweise, wenn", "Please let us know if")}</p>
      <ul>
        {[
          t("Angaben falsch oder veraltet sind,", "information is incorrect or out of date,"),
          t("eine Verwaltungsleistung fehlt,", "a service is missing,"),
          t("ein Link nicht funktioniert,", "a link is broken,"),
          t("eine zuständige Stelle falsch zugeordnet ist,", "the wrong office is listed,"),
          t(
            "eine Adresse oder ein Standort auf der Karte nicht stimmt oder",
            "an address or map location is incorrect, or",
          ),
          t(
            "Sie bei der Nutzung auf eine Barriere stoßen.",
            "you encounter an accessibility issue.",
          ),
        ].map((text) => (
          <li key={text}>{text}</li>
        ))}
      </ul>
      <p>
        {t(
          "Damit wir Ihren Hinweis schnell zuordnen können, nennen Sie uns bitte die betreffende Seite, den ausgewählten Ort und eine kurze Beschreibung des Problems.",
          "Please include the page, the selected location and a short description of the problem.",
        )}
      </p>
      <p>
        {t(
          "Den Link zu einer Verwaltungsleistung können Sie über „Direktlink kopieren“ übernehmen und Ihrer Nachricht hinzufügen.",
          "Use “Copy direct link” on a service page to include the link in your message.",
        )}
      </p>
      <strong>
        {t(
          "Bitte senden Sie uns keine vertraulichen Unterlagen, Ausweiskopien oder persönlichen Antragsdaten über diesen Kontaktweg.",
          "Please do not send confidential documents, copies of identity documents or personal application details through this channel.",
        )}
      </strong>
      <ContactLink feedback>{t("Hinweis senden", "Send feedback")}</ContactLink>
    </section>
  );
}

export function HelpPage() {
  const { t, view, lang } = usePortalSettings();
  return (
    <>
      <div className="stack help-heading">
        <h1>{t("Hilfe und Kontakt", "Help and contact")}</h1>
        <strong>{t("Wie können wir Ihnen helfen?", "How can we help you?")}</strong>
        <p>
          {view.presentation.help?.[lang] ??
            t(
              "Hier finden Sie Antworten auf häufige Fragen zur Nutzung des Serviceportals. Sie erfahren, wie Sie die passende Verwaltungsleistung finden, welche Behörde für Ihr Anliegen zuständig ist und wo Sie persönliche Unterstützung erhalten.",
              "Find answers to common questions about this portal. Learn how to find the service you need, which office is responsible and where to get personal assistance.",
            )}
        </p>
      </div>
      <JumpLinks />
      <div className="help-layout">
        <HelpQuestions />
        <Support />
      </div>
    </>
  );
}
