import {
  Archive,
  Armchair,
  ArrowRight,
  ArrowRightLeft,
  Baby,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  Car,
  ChartColumn,
  ClipboardList,
  Coins,
  Factory,
  FileBadge,
  FlaskConical,
  Flower2,
  Globe,
  GraduationCap,
  Handshake,
  HeartPulse,
  House,
  IdCard,
  Landmark,
  Leaf,
  MapPinned,
  MessageCircle,
  Palette,
  PawPrint,
  PiggyBank,
  Plane,
  Scale,
  ScrollText,
  ShieldCheck,
  ShieldPlus,
  ShoppingBag,
  TreePine,
  Truck,
  Users,
  Wrench,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Go } from "./navigation";
import { usePageResult } from "./page-result";
import { loadTopics } from "./research";
import "./topics.css";

type Audience = "privat" | "unternehmen";
type Preview = NonNullable<Awaited<ReturnType<typeof loadTopics>>>;
const symbols: [RegExp, typeof House][] = [
  [/register|kataster/i, Archive],
  [/ausschreibung|öffentliche aufträge/i, ClipboardList],
  [/statistik|berichtspflicht/i, ChartColumn],
  [/forschung|entwicklung/i, FlaskConical],
  [/logistik|transport/i, Truck],
  [/veranstaltung/i, CalendarDays],
  [/geschäftsauflösung|unternehmensübergang/i, ArrowRightLeft],
  [/notlage|opferhilfe/i, ShieldPlus],
  [/altersvorsorge|ruhestand/i, Armchair],
  [/sterbefall|nachlass/i, Flower2],
  [/migration|integration/i, MapPinned],
  [/finanzierung|förderung/i, PiggyBank],
  [/reisen|tourismus/i, Plane],
  [/geburt|schwanger/i, Baby],
  [/familie|ehe|kinder|jugend/i, Users],
  [/bau|wohn|umzug|grundstück/i, House],
  [/verkehr|mobilität|fahrzeug|führerschein/i, Car],
  [/beruf|arbeit|personal|beschäftig/i, BriefcaseBusiness],
  [/schule|bildung|studium|ausbildung/i, GraduationCap],
  [/gesund|pflege|behinderung|krank/i, HeartPulse],
  [/natur|umwelt|klima|energie|abfall/i, Leaf],
  [/finanz|steuer|geld|förder|abgab/i, Coins],
  [/ausweis|dokument|pass|melderecht/i, IdCard],
  [/einwander|ausland|international|migration|zuwander|einreise/i, Globe],
  [/recht|justiz|gericht/i, Scale],
  [/sicherheit|katastroph|notfall/i, ShieldCheck],
  [/beratung|hilfe/i, MessageCircle],
  [/gründ|gewerbe|unternehmensstart/i, Building2],
  [/genehmigung|pflicht|erlaubnis/i, FileBadge],
  [/industrie|produktion|anlagen/i, Factory],
  [/handwerk|technik/i, Wrench],
  [/tier/i, PawPrint],
  [/handel|verbrauch/i, ShoppingBag],
  [/kultur|freizeit|sport/i, Palette],
  [/landwirtschaft|forst/i, TreePine],
  [/sozial|ehrenamt|verein/i, Handshake],
  [/wahl|politik|verwaltung/i, Landmark],
];
export function TopicGrid({ items, page }: Readonly<{ items: Preview[Audience]; page: Audience }>) {
  const { lang, t } = usePageResult();
  return (
    <ul className="topic-grid">
      {items.map((item) => {
        const Icon =
          symbols.find(([pattern]) => pattern.test(item.name))?.[1] ??
          (page === "privat" ? BookOpen : ScrollText);
        return (
          <li className="topic-card" key={item.id}>
            <span className="topic-symbol">
              <Icon size={24} aria-hidden="true" />
            </span>
            <Go
              className="topic-link"
              description={
                item.examples.length
                  ? `topic-info-${item.id} topic-count-${item.id}`
                  : `topic-count-${item.id}`
              }
              to={{ page, topic: item.id }}
            >
              <strong lang="de">{item.name}</strong>
            </Go>
            {item.examples.length > 0 && (
              <span id={`topic-info-${item.id}`} className="topic-examples" lang="de">
                {item.examples.join(" · ")}
              </span>
            )}
            <span id={`topic-count-${item.id}`} className="topic-count" lang={lang}>
              {item.count}{" "}
              {item.count === 1 ? t("Leistung", "service") : t("Leistungen", "services")}{" "}
              <ArrowRight size={19} aria-hidden="true" />
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function useTopicPreview(area: string) {
  const [loaded, setLoaded] = useState<{ area: string; value: Preview | null }>();
  const data = loaded?.area === area ? loaded.value : undefined;
  useEffect(() => {
    const controller = new AbortController();
    loadTopics({ data: { area }, signal: controller.signal })
      .then((value) => {
        if (!controller.signal.aborted) setLoaded({ area, value });
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoaded({ area, value: null });
      });
    return () => controller.abort();
  }, [area]);

  return data;
}
export function TopicPreview() {
  const { area, t } = usePageResult();
  const [audience, setAudience] = useState<Audience>("privat");

  const data = useTopicPreview(area);
  const items = data?.[audience] ?? [];
  const residents = audience === "privat";
  return (
    <section className="stack home-topics" aria-labelledby="topics-title">
      <h2 id="topics-title">{t("Leistungen nach Themen", "Services by topic")}</h2>
      <div className="audiences">
        <button type="button" aria-pressed={residents} onClick={() => setAudience("privat")}>
          <Users size={20} aria-hidden="true" />
          {t("Lebenslagen", "Life events")}
        </button>
        <button type="button" aria-pressed={!residents} onClick={() => setAudience("unternehmen")}>
          <BriefcaseBusiness size={20} aria-hidden="true" />
          {t("Für Unternehmen", "For businesses")}
        </button>
      </div>
      {data === undefined && (
        <p>
          <output>{t("Themen werden geladen …", "Loading topics…")}</output>
        </p>
      )}
      {data !== undefined && items.length > 0 && (
        <TopicGrid page={audience} items={items.slice(0, 6)} />
      )}
      {data !== undefined && !items.length && (
        <p>
          {data
            ? t("Für dieses Gebiet sind keine Themen zugeordnet.", "No topics for this area.")
            : t(
                "Die Themenvorschau ist momentan nicht verfügbar.",
                "Topic preview currently unavailable.",
              )}
        </p>
      )}
      <div className="topic-more">
        <Go to={{ page: "privat" }}>
          {t("Alle Lebenslagen", "All life events")}
          {data?.privat.length ? ` (${data.privat.length})` : ""}{" "}
          <ArrowRight size={18} aria-hidden="true" />
        </Go>
        <Go to={{ page: "unternehmen" }}>
          {t("Alle Unternehmenslagen", "All business topics")}
          {data?.unternehmen.length ? ` (${data.unternehmen.length})` : ""}{" "}
          <ArrowRight size={18} aria-hidden="true" />
        </Go>
      </div>
    </section>
  );
}
