import { ArrowRight, BriefcaseBusiness, Users } from "lucide-react";
import { Go, Rows, usePortal } from "./navigation";
import "./topics.css";

function TopicNavigation({ offset, total }: { offset: number; total: number }) {
  const { params, t } = usePortal();
  const link = (start: number) => ({
    page: params.page,
    topic: params.topic,
    offset: start ? String(start) : undefined,
  });
  return (
    <nav className="pagination" aria-label={t("Leistungsseiten", "Service pages")}>
      {offset > 0 && <Go to={link(offset - 20)}>{t("Zurück", "Previous")}</Go>}
      <span>
        {t("Seite", "Page")} {1 + offset / 20} / {Math.ceil(total / 20)}
      </span>
      {offset + 20 < total && <Go to={link(offset + 20)}>{t("Weiter", "Next")}</Go>}
    </nav>
  );
}

export function TopicsPage() {
  const { params, result, t } = usePortal();
  if (result.type !== "page") return null;
  const topic = result.topics[0];
  const page = params.page;
  const title =
    page === "privat"
      ? t("Für Bürgerinnen und Bürger", "For residents")
      : t("Für Unternehmen", "For businesses");

  return (
    <>
      <TopicHeading title={title} />
      {!topic ? (
        <section className="info stack">
          <p>
            {t(
              "Für dieses Thema liegen am gewählten Ort keine passenden Zuordnungen vor.",
              "There are no matching entries for this topic at the selected location.",
            )}
          </p>
          {params.topic && <Go to={{ page }}>{t("Alle Themen", "All topics")}</Go>}
        </section>
      ) : (
        <>
          {!topic.ancestors.length && (
            <p>
              {t(
                "Wählen Sie ein Thema aus. Welche Leistungen angezeigt werden, hängt vom gewählten Ort ab.",
                "Choose a topic. Available services depend on the selected location. Topics and services are listed in German.",
              )}
            </p>
          )}
          {topic.children.length > 0 && (
            <ul className="topic-grid" lang="de">
              {topic.children.map((child) => (
                <li key={child.id}>
                  <Go className="topic-link" to={{ page, topic: child.id }}>
                    {child.name}
                    <ArrowRight size={18} aria-hidden="true" />
                  </Go>
                </li>
              ))}
            </ul>
          )}
          {topic.total > 0 && (
            <section className="stack">
              <h2>{t("Leistungen zu diesem Thema", "Services for this topic")}</h2>
              <Rows items={topic.items} />
              {topic.total > 20 && <TopicNavigation offset={topic.offset} total={topic.total} />}
            </section>
          )}
        </>
      )}
      <section className="info stack">
        <h2>{t("Weitere Leistungen", "More services")}</h2>
        <p>
          {t(
            "Nicht alle Leistungen sind einem Thema zugeordnet. Nutzen Sie auch die Suche oder das alphabetische Verzeichnis.",
            "Some services have no topic. You can also use the search or the alphabetical directory.",
          )}
        </p>
        <Go to={{ page: "suche" }}>{t("Leistung suchen", "Find a service")}</Go>
        <Go to={{ page: "az" }}>{t("Leistungen von A–Z", "Services A–Z")}</Go>
      </section>
    </>
  );
}
function TopicHeading({ title }: Readonly<{ title: string }>) {
  const { params, result, t, lang } = usePortal();
  if (result.type !== "page") return null;
  const topic = result.topics[0];
  const page = params.page;
  const Icon = page === "privat" ? Users : BriefcaseBusiness;
  return (
    <>
      {topic?.ancestors.length ? (
        <nav className="topic-trail" aria-label={t("Themenpfad", "Topic path")}>
          {topic.ancestors.map(({ id, name }, index) => (
            <Go key={id} to={{ page, topic: index ? id : undefined }}>
              <span lang={index ? "de" : lang}>{index ? name : title}</span>
            </Go>
          ))}
        </nav>
      ) : null}
      <h1 className="with-icon">
        <Icon aria-hidden="true" />
        {topic?.ancestors.length ? <span lang="de">{topic.name}</span> : title}
      </h1>
    </>
  );
}
