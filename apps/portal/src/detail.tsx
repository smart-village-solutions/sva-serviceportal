import {
  CircleHelp,
  Clock,
  FilePenLine,
  Globe,
  Landmark,
  Link2,
  Mail,
  Monitor,
  Phone,
  Printer,
} from "lucide-react";
import { Fragment, type ReactNode, useState } from "react";
import { Remember } from "./account";
import { applicationTarget } from "./application-target";
import { BackToTop, Contents, OfficeMap, SectionIcon } from "./detail-guide";
import { organizeSections, type ServiceSection } from "./detail-sections";
import { EmergencyNotice, Feedback } from "./feedback";
import { ChooseOfficeLocation } from "./location-dialog";
import { Go, Rows } from "./navigation";
import { usePageResource, usePageResult } from "./page-result";
import type { DetailData } from "./portal-result";
import { PrintService } from "./print";

import { recall, retryPart } from "./research";
import { Retry } from "./retry";
import { StreetMap } from "./street-map";

function External({
  href,
  children,
  description,
}: Readonly<{
  href: string;
  children: ReactNode;
  description?: string;
}>) {
  const { t } = usePageResult();
  if (/^(mailto|tel):/i.test(href))
    return (
      <a href={href} aria-describedby={description}>
        {children}
      </a>
    );
  return (
    <a
      href={href}
      aria-describedby={description}
      target="_blank"
      rel="noopener noreferrer"
      referrerPolicy="no-referrer"
    >
      {children} <span aria-hidden="true">↗</span>{" "}
      <span className="sr">{t("Neuer Tab", "New tab")}</span>
    </a>
  );
}
function Share() {
  const { t } = usePageResult();
  const resource = usePageResource();
  const [url, setUrl] = useState("");
  const [copied, setCopied] = useState(false);
  async function share() {
    if (resource?.kind !== "service") return;
    try {
      await navigator.clipboard.writeText(resource.url);
      setCopied(true);
    } catch {
      setUrl(resource.url);
    }
  }
  return (
    <div className="service-share">
      <button className="dismiss" type="button" onClick={share}>
        <Link2 aria-hidden="true" size={18} />
        {t("Direktlink kopieren", "Copy direct link")}
      </button>
      {copied && <output>{t("Link kopiert", "Link copied")}</output>}
      {url && (
        <input
          aria-label={t("Direktlink", "Direct link")}
          readOnly
          value={url}
          onFocus={(e) => e.target.select()}
        />
      )}
    </div>
  );
}

function Office({
  part,
  setPart,
}: Readonly<{
  part: DetailData["officePart"];
  setPart: (value: DetailData["officePart"]) => void;
}>) {
  const [attempt, setAttempt] = useState(0);
  const { result, t, area } = usePageResult();
  const { view } = result;
  if (result.type !== "detail") return null;
  if (view.presentation.features.location && area === view.defaultAreaId)
    return <ChooseOfficeLocation />;
  const { offices, help, failure } = part;
  const retry = (
    <Retry
      key={attempt}
      wait={part.wait}
      run={async () => {
        const fresh = await retryPart({ data: { area, service: result.id, part: "office" } });
        if (fresh.office) setPart(fresh.office);
        setAttempt((x) => x + 1);
      }}
    />
  );
  if (failure === "office")
    return (
      <>
        <p role="alert">
          {t(
            "Die zuständige Stelle konnte nicht geladen werden.",
            "The office could not be loaded.",
          )}
        </p>
        {retry}
      </>
    );
  if (!offices.length) return <OfficeHelp help={help} retry={failure === "help" ? retry : null} />;
  return <OfficeRows offices={offices} />;
}
function OfficeHelp({
  help,
  retry,
}: Readonly<{ help: DetailData["officePart"]["help"]; retry: ReactNode }>) {
  const { t } = usePageResult();
  return (
    <>
      <p>
        {t("Für diesen Ort liegt keine Zuordnung vor.", "No office is listed for this location.")}
      </p>
      {retry && (
        <p role="alert">
          {t("Die allgemeine Hilfe konnte nicht geladen werden.", "General contact unavailable.")}
        </p>
      )}
      {retry}
      {help && (
        <section className="stack">
          <h3 className="with-icon">
            <CircleHelp size={18} aria-hidden="true" />
            {t("Allgemeine Hilfe", "General help")}
          </h3>
          <p className="official">{help.address}</p>
          {help.linkBlocked && <EmergencyNotice />}
          {help.website && (
            <External href={help.website}>
              {t("Website der Verwaltung", "Local authority website")}
            </External>
          )}
        </section>
      )}
      {!help && <Go to={{ page: "behoerden" }}>{t("Behörden vor Ort", "Offices in this area")}</Go>}
      <Go to={{ page: "hilfe" }}>{t("Hilfe und Kontakt", "Help and contact")}</Go>
    </>
  );
}
function AccessInfo({
  address: a,
}: Readonly<{
  address: DetailData["officePart"]["offices"][number]["addresses"][number];
}>) {
  const lines = [
    ...a.access,
    ...a.parking.map((x) => `Parken · ${x}`),
    ...a.stops.map((x) => `Haltestelle · ${x}`),
  ];
  return (
    <>
      {[...new Set(lines)].map((line) => (
        <Fragment key={line}>
          {"\n"}
          {line}
        </Fragment>
      ))}
      {a.directionsUrl && (
        <>
          {"\n"}
          <External href={a.directionsUrl}>{a.directionsTitle || "Anfahrtsbeschreibung"}</External>
        </>
      )}
    </>
  );
}
type OfficeData = DetailData["officePart"]["offices"][number];
function standaloneWebsite(o: OfficeData) {
  const site = o.contacts.length === 1 ? o.contacts[0] : undefined;
  if (site?.type !== "WWW" || !site.url) return;
  if (o.mapId || o.people.length || o.addresses.length) return;
  if ([o.linkBlocked, o.note, o.appointmentRequired, o.appointment, o.hours].some(Boolean)) return;
  return site.url;
}
function OfficeContact({ office: o }: Readonly<{ office: OfficeData }>) {
  const { t } = usePageResult();
  function contactLabel(type: string) {
    if (type === "WWW") return [Globe, "Website"] as const;
    if (type === "Mail") return [Mail, t("E-Mail", "Email")] as const;
    if (type === "Fax") return [Printer, "Fax"] as const;
    return [Phone, t("Telefon", "Phone")] as const;
  }
  if (!o.hours && !o.contacts.length) return null;
  return (
    <div className="office-contact">
      {o.contacts.length > 0 && (
        <div className="stack">
          <dl className="contact-list">
            {o.contacts.map((c) => {
              const [Icon, label] = contactLabel(c.type);
              return (
                <Fragment key={c.type + c.value}>
                  <dt>
                    <Icon size={18} aria-hidden="true" />
                    {label}
                  </dt>
                  <dd>
                    {c.url ? (
                      <External href={c.url}>
                        {c.type === "WWW" ? new URL(c.url).hostname || c.value : c.value}
                      </External>
                    ) : (
                      c.value
                    )}
                  </dd>
                </Fragment>
              );
            })}
          </dl>
        </div>
      )}
      {o.hours && (
        <div className="stack">
          <h4 className="with-icon">
            <Clock size={18} aria-hidden="true" />
            {t("Öffnungszeiten", "Opening hours")}
          </h4>
          <p className="office-hours" lang="de">
            {o.hours}
          </p>
        </div>
      )}
    </div>
  );
}
function OfficeLocation({ office: o }: Readonly<{ office: OfficeData }>) {
  const { result } = usePageResult();
  return (
    <>
      {o.addresses.map((a) => (
        <p key={JSON.stringify(a)} className="official" lang="de">
          {a.type && (
            <>
              {a.type}
              {"\n"}
            </>
          )}
          {a.mapQuery ? (
            <External
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(o.mapTarget || a.mapQuery)}`}
            >
              {a.location}
              <span className="sr"> · Google Maps</span>
            </External>
          ) : (
            a.location
          )}
          {a.comment && (
            <>
              {a.location && "\n"}
              {a.comment}
            </>
          )}
          <AccessInfo address={a} />
        </p>
      ))}
      {result.fixture ? (
        <OfficeMap area={o.addressArea} example />
      ) : (
        o.mapId && <StreetMap key={o.mapId} id={o.mapId} label={o.name} />
      )}
    </>
  );
}
function OfficeRow({ office: o }: Readonly<{ office: OfficeData }>) {
  const { t } = usePageResult();
  const website = standaloneWebsite(o);
  if (website) {
    return (
      <section id={`stelle-${o.id}`} className="office office-link" lang="de">
        <h3>
          <External href={website}>{o.name}</External>
        </h3>
      </section>
    );
  }
  return (
    <section id={`stelle-${o.id}`} className="office">
      <h3 lang="de">{o.name}</h3>
      {o.linkBlocked && <EmergencyNotice />}
      {o.note && <p lang="de">{o.note}</p>}
      {o.appointmentRequired && <p>{t("Termin erforderlich", "Appointment required")}</p>}
      {o.appointment && (
        <External href={o.appointment}>{t("Termin vereinbaren", "Book an appointment")}</External>
      )}
      <OfficeLocation office={o} />
      <People people={o.people} />
      <OfficeContact office={o} />
    </section>
  );
}
export function OfficeRows({ offices }: { offices: OfficeData[] }) {
  return offices.map((office) => <OfficeRow key={office.id} office={office} />);
}
function People({
  people,
}: Readonly<{ people: DetailData["officePart"]["offices"][number]["people"] }>) {
  const { t } = usePageResult();
  if (!people.length) return null;
  return (
    <div className="office-contact stack">
      <h4 className="with-icon">
        <Mail size={18} aria-hidden="true" />
        {t("Ansprechpersonen", "Contact persons")}
      </h4>
      {people.map((p) => (
        <div key={JSON.stringify(p)} className="stack" lang="de">
          <strong>{p.name}</strong>
          {p.contacts.map((c) => (
            <p key={c.type + c.value}>
              {c.type} · {c.url ? <External href={c.url}>{c.value}</External> : c.value}
            </p>
          ))}
        </div>
      ))}
    </div>
  );
}
function Actions() {
  const { result, t, lang } = usePageResult();
  if (result.type !== "detail" || (!result.actions.length && !result.unavailableLink)) return null;
  return (
    <section className="stack online-services">
      <h2 className="with-icon">
        <Monitor aria-hidden="true" />
        {t("Onlinedienste", "Online services")}
      </h2>
      {result.unavailableLink && (
        <p>
          <output>
            {t(
              "Ein Antragslink ist derzeit nicht verfügbar.",
              "An application link is currently unavailable.",
            )}
          </output>
        </p>
      )}
      <div className="service-actions">
        {result.actions.map((action) => (
          <div className="application stack" key={action.key}>
            <External href={action.url} description={action.key}>
              <span lang="de">{action.name}</span>
            </External>
            <span className="sr" id={action.key}>
              {applicationTarget(action.url, lang === "en")}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
function RelatedServices() {
  const { result, t } = usePageResult();
  if (result.type !== "detail" || !result.related.length) return null;
  return (
    <section className="stack" aria-labelledby="related-heading">
      <h2 className="with-icon" id="related-heading" tabIndex={-1}>
        <Link2 aria-hidden="true" />
        {t("Zugehörige Leistungen", "Related services")}
      </h2>
      <Rows items={result.related} />
    </section>
  );
}
function ServiceIntro({
  result,
  hasSections,
}: Readonly<{ result: DetailData; hasSections: boolean }>) {
  const { params, t } = usePageResult();
  return (
    <div className="stack service-intro">
      <div className="service-heading">
        <h1 id="service-title" tabIndex={-1} lang={result.language}>
          {result.name}
        </h1>
        <div className="service-actions">
          <Remember item={{ kind: "service", id: result.id, name: result.name }} />
          <Share />
          <PrintService />
        </div>
      </div>
      {!result.intro && !hasSections ? (
        <p>
          {t(
            "Für diese Leistung liegt derzeit keine Beschreibung vor.",
            "There is currently no description for this service.",
          )}
        </p>
      ) : (
        params.lang &&
        result.language === "de" && <p>Service information is currently available in German.</p>
      )}
      {result.intro && (
        <p className="official lead" lang={result.introLang}>
          {result.intro}
        </p>
      )}
      <References links={result.introReferences} />
    </div>
  );
}
function ServiceMetadata({
  result,
  metadata,
}: Readonly<{ result: DetailData; metadata: ServiceSection[] }>) {
  const { t } = usePageResult();
  if (!metadata.length && !result.updated) return null;
  return (
    <div className="service-meta stack">
      {metadata.length > 0 && (
        <dl>
          {metadata.map((section) => (
            <div lang={section.lang} key={section.key + section.title}>
              <dt>{section.title}</dt>
              <dd>
                <SectionContent section={section} />
              </dd>
            </div>
          ))}
        </dl>
      )}
      {result.updated && (
        <small>
          {t("Stand", "Updated")} <time dateTime={result.updated}>{result.updated}</time>
        </small>
      )}
    </div>
  );
}
function ReturnLink() {
  const { params, t } = usePageResult();
  if (params.page === "az")
    return (
      <Go to={{ page: "az", letter: params.letter, offset: params.offset }}>
        {t("Zurück zu A–Z", "Back to A–Z")}
      </Go>
    );
  if (params.page === "privat" || params.page === "unternehmen")
    return (
      <Go to={{ page: params.page, topic: params.topic, offset: params.offset }}>
        {t("Zurück zu den Themen", "Back to topics")}
      </Go>
    );
  return (
    <Go to={{ page: "suche", ref: params.ref, offset: params.offset }}>
      {recall(params.ref)
        ? t("Zurück zu den Treffern", "Back to results")
        : t("Neue Suche", "New search")}
    </Go>
  );
}

function ResponsibleOffice({ children }: Readonly<{ children: ReactNode }>) {
  const { t } = usePageResult();
  return (
    <section className="stack info" id="stelle" aria-labelledby="office-heading" tabIndex={-1}>
      <h2 className="with-icon" id="office-heading">
        <Landmark aria-hidden="true" />
        {t("Zuständige Stelle", "Responsible office")}
      </h2>
      {children}
    </section>
  );
}
export function Detail() {
  const { result, area, lang } = usePageResult();
  if (result.type !== "detail") return null;
  return <DetailContent key={JSON.stringify([result.id, area, lang])} result={result} />;
}

function DetailContent({ result }: Readonly<{ result: DetailData }>) {
  const [office, setOffice] = useState(result.officePart);
  const [forms, setForms] = useState(result.formPart);
  const { metadata, sections } = organizeSections(result.sections);
  const relatedFirst = !result.intro && !sections.some((s) => s.body);
  return (
    <article id="leistung" className="stack service-detail" aria-labelledby="service-title">
      <ServiceIntro result={result} hasSections={sections.length > 0} />
      <div className="service-layout">
        {result.linkBlocked && <EmergencyNotice />}
        <Actions />
        <Contents
          sections={sections}
          relatedFirst={relatedFirst}
          hasForms={!forms.failure && forms.forms.length > 0}
          hasOffices={office.offices.length > 0}
        />
        <div className="stack service-body">
          {relatedFirst && <RelatedServices />}

          <Forms part={forms} setPart={setForms} />
          <ResponsibleOffice>
            <Office part={office} setPart={setOffice} />
          </ResponsibleOffice>
          {sections.map((section) => (
            <section
              className="stack service-section"
              key={section.key + section.anchor}
              lang={section.lang}
            >
              <h2 id={section.anchor} tabIndex={-1} className="with-icon">
                <SectionIcon code={section.key} title={section.title} size={26} />
                {section.title}
              </h2>
              {section.fees ? (
                section.fees.map((fee, index) => (
                  <div className="fee-block" key={fee.anchor} id={index ? fee.anchor : undefined}>
                    {fee.localArea && <strong>{fee.localArea}</strong>}
                    <SectionContent section={fee} />
                    {fee.supplement && <SectionContent section={fee.supplement} />}
                  </div>
                ))
              ) : (
                <>
                  <SectionContent section={section} />
                  {section.supplement && <SectionContent section={section.supplement} />}
                </>
              )}
            </section>
          ))}
          {!relatedFirst && <RelatedServices />}
          <ServiceMetadata result={result} metadata={metadata} />
        </div>
      </div>
      <ReturnLink />
      <Feedback />
      <BackToTop />
    </article>
  );
}

function SectionContent({ section }: Readonly<{ section: ServiceSection }>) {
  const { entries, references, parts, body } = section;
  const assigned = new Set(entries.flatMap((item) => item.links));
  return (
    <>
      {entries.length ? (
        <ul className="service-entries">
          {entries.map((item) => (
            <li className="service-entry" key={item.id}>
              {(item.name || item.value) && (
                <div className="entry-heading">
                  {item.name && <span>{item.name}</span>}
                  {item.value && <strong>{item.value}</strong>}
                </div>
              )}
              {item.notes.length > 0 && <p className="official">{item.notes.join("\n")}</p>}
              {item.links.map((index) => {
                const link = references[index];
                return link?.url ? (
                  <External href={link.url} key={index}>
                    {link.name}
                  </External>
                ) : null;
              })}
            </li>
          ))}
        </ul>
      ) : parts.length ? (
        <SectionParts parts={parts} />
      ) : (
        body && <p className="official">{body}</p>
      )}
      <References links={references.filter((_, index) => !assigned.has(index))} />
    </>
  );
}
function References({ links }: Readonly<{ links: ServiceSection["references"] }>) {
  return links.map((link) =>
    link.url ? (
      <External href={link.url} key={link.name + link.url}>
        {link.name}
      </External>
    ) : (
      <p key={link.name}>{link.name}</p>
    ),
  );
}
function SectionParts({
  parts,
  inline = false,
}: {
  parts: ServiceSection["parts"];
  inline?: boolean;
}): ReactNode {
  return parts.map((part) => {
    if (part.kind === "text")
      return inline ? (
        part.value
      ) : (
        <p className="official" key={part.id}>
          {part.value}
        </p>
      );
    const Tag = part.kind;
    if (Tag === "table")
      return (
        <div className="service-table" key={part.id}>
          <table>
            <SectionParts parts={part.children} />
          </table>
        </div>
      );
    return (
      <Tag key={part.id} className={Tag === "p" ? "official" : undefined}>
        <SectionParts parts={part.children} inline={Tag === "p"} />
      </Tag>
    );
  });
}

function Forms({
  part,
  setPart,
}: Readonly<{ part: DetailData["formPart"]; setPart: (value: DetailData["formPart"]) => void }>) {
  const [attempt, setAttempt] = useState(0);
  const { result, t } = usePageResult();
  if (result.type !== "detail") return null;
  const { forms, failure } = part;
  if (failure)
    return (
      <>
        <p role="alert">{t("Formulare konnten nicht geladen werden.", "Forms unavailable.")}</p>
        <Retry
          key={attempt}
          wait={part.wait}
          run={async () => {
            const fresh = await retryPart({
              data: { area: result.area, service: result.id, part: "forms" },
            });
            if (fresh.forms) setPart(fresh.forms);
            setAttempt((x) => x + 1);
          }}
        />
      </>
    );
  if (!forms.length) return null;
  return (
    <section id="formulare" tabIndex={-1} className="stack" data-forms="">
      <h2 className="with-icon">
        <FilePenLine aria-hidden="true" />
        {t("Formulare", "Forms")}
      </h2>
      {part.linkBlocked && <EmergencyNotice />}
      {forms.map((form) =>
        form.urls.length ? (
          form.urls.map((url, i) => (
            <External key={form.id + url} href={url}>
              {form.name}
              {form.urls.length > 1 ? ` (${i + 1}/${form.urls.length})` : ""}
            </External>
          ))
        ) : (
          <p key={form.id}>{form.name}</p>
        ),
      )}
    </section>
  );
}
