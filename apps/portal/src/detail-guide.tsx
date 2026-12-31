import {
  ArrowUp,
  ChevronDown,
  ClipboardCheck,
  Clock,
  Euro,
  FilePenLine,
  Files,
  FileText,
  Gavel,
  Info,
  Landmark,
  Lightbulb,
  Link2,
  ListOrdered,
  type LucideIcon,
  MapPin,
  Scale,
  TextQuote,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { MapCredit } from "./map-credit";

import { usePageResult } from "./page-result";

const icons = new Map<string, LucideIcon>([
  ["KURZTEXT", TextQuote],
  ["TEASER", TextQuote],
  ["GEBUEHREN", Euro],
  ["FRISTEN", Clock],
  ["RECHTSBEHELF", Gavel],
  ["WEITEREINFO", Link2],
  ["WASWISSEN", Lightbulb],
  ["LLGBESCHREIBUNG", Info],
  ["Beschreibung", Info],
  ["ZUSTSTELLE", Landmark],
  ["VORAUSSETZUNG", ClipboardCheck],
  ["Voraussetzungen", ClipboardCheck],
  ["WASMITBRINGEN", Files],
  ["Unterlagen", Files],
  ["Erforderliche Unterlagen", Files],
  ["VERFAHRENSABLAUF", ListOrdered],
  ["Verfahrensablauf", ListOrdered],
  ["Ablauf", ListOrdered],
  ["FRIST", Clock],
  ["Fristen", Clock],
  ["Bearbeitungsdauer", Clock],
  ["BEARBEITUNGSDAUER", Clock],
  ["Kosten", Euro],
  ["KOSTEN", Euro],
  ["Gebühren", Euro],
  ["RECHTSGRUNDLAGE", Scale],
  ["Rechtsgrundlage", Scale],
  ["Rechtsgrundlagen", Scale],
]);
type Entry = { lang: string; key: string; title: string; anchor: string };
export function SectionIcon({
  code,
  title,
  size,
}: Readonly<{ code: string; title: string; size: number }>) {
  const Icon =
    icons.get(code.split("-")[0] ?? "") ?? icons.get(title.split(" · ")[0] ?? "") ?? FileText;
  return <Icon size={size} aria-hidden="true" />;
}
function observeContents(nav: HTMLElement, collapse: () => void) {
  const links = Array.from(nav.querySelectorAll<HTMLAnchorElement>("a[href^='#']"), (link) => ({
    link,
    target: document.getElementById(link.hash.slice(1)),
  }));
  function jump(event: MouseEvent) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element && event.target.closest("a");
    if (!link) return;
    collapse();
    document.getElementById(link.hash.slice(1))?.focus();
  }
  function markSection() {
    const bottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
    const current = bottom
      ? links.at(-1)
      : links.findLast(
          ({ target }) => target && target.getBoundingClientRect().top <= window.innerHeight * 0.15,
        );
    for (const entry of links) {
      if (current === entry) entry.link.setAttribute("aria-current", "location");
      else entry.link.removeAttribute("aria-current");
    }
  }
  function measure() {
    const margin = 2 * Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
    nav.classList.toggle("fits", nav.offsetHeight + margin <= window.innerHeight);
    markSection();
  }
  const resize = new ResizeObserver(measure);
  nav.addEventListener("click", jump);
  resize.observe(nav);
  if (nav.parentElement) resize.observe(nav.parentElement);
  measure();
  window.addEventListener("scroll", markSection, { passive: true });
  window.addEventListener("resize", measure);
  return () => {
    resize.disconnect();
    nav.removeEventListener("click", jump);
    window.removeEventListener("scroll", markSection);
    window.removeEventListener("resize", measure);
  };
}

export function BackToTop() {
  const { t } = usePageResult();
  return (
    <a className="with-icon back-to-top" href="#service-title">
      <ArrowUp size={18} aria-hidden="true" />
      {t("Zum Seitenanfang", "Back to top")}
    </a>
  );
}

export function Contents({
  sections,
  relatedFirst,
  hasForms,
  hasOffices,
}: Readonly<{ sections: Entry[]; relatedFirst: boolean; hasForms: boolean; hasOffices: boolean }>) {
  const { t, result } = usePageResult();
  const nav = useRef<HTMLElement>(null);
  const [expanded, setExpanded] = useState<boolean | undefined>(undefined);
  useEffect(() => {
    setExpanded(false);
  }, []);
  useEffect(() => {
    if (nav.current) return observeContents(nav.current, () => setExpanded(false));
  });
  if (result.type !== "detail") return null;
  const title = t("Auf dieser Seite", "On this page");
  const relatedLink = result.related.length > 0 && (
    <a className="with-icon" href="#related-heading">
      <Link2 size={18} aria-hidden="true" />
      {t("Zugehörige Leistungen", "Related services")}
    </a>
  );
  return (
    <nav ref={nav} className="contents" aria-label={title}>
      {expanded !== undefined && (
        <button
          type="button"
          className="with-icon contents-toggle"
          aria-controls="service-links"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {title}
          <ChevronDown size={18} aria-hidden="true" />
        </button>
      )}
      <div id="service-links">
        {relatedFirst && relatedLink}
        {hasForms && (
          <a className="with-icon" href="#formulare">
            <FilePenLine size={18} aria-hidden="true" />
            {sections.some((s) => s.title === "Formulare")
              ? t("Zu den Formularen", "Go to forms")
              : t("Formulare", "Forms")}
          </a>
        )}
        <a className="with-icon office-jump" href="#stelle">
          <Landmark size={18} aria-hidden="true" />
          {hasOffices
            ? t("Kontakt vor Ort", "Local contact")
            : t("Kontakt und Hilfe", "Contact and help")}
        </a>
        {sections.map(({ key, title, anchor, lang }) => (
          <a className="with-icon" key={key + anchor} lang={lang} href={`#${anchor}`}>
            <SectionIcon code={key} title={title} size={18} />
            {title}
          </a>
        ))}
        {!relatedFirst && relatedLink}
      </div>
    </nav>
  );
}
export function OfficeMap({ area, example }: Readonly<{ area: string; example: boolean }>) {
  const { t, result } = usePageResult();
  const { view } = result;
  const shapes = view.geography.geometry?.shapes;
  if (!shapes) return null;
  const matches = shapes.filter((s) => s.name === area.trim().replace(/^(Stadt|Gemeinde) /, ""));
  const focus = matches.length === 1 ? matches[0] : null;
  if (!focus) return null;
  const height = Math.max(focus.height, focus.width / 2) * 1.18;
  const x = focus.x + focus.width / 2 - height;
  const y = focus.y + (focus.height - height) / 2;
  return (
    <figure className="office-map">
      <div>
        <svg viewBox={`${x} ${y} ${height * 2} ${height}`} aria-hidden="true">
          {shapes
            .filter(
              (s) =>
                s.x < x + height * 2 && s.x + s.width > x && s.y < y + height && s.y + s.height > y,
            )
            .map((s) => (
              <path
                key={s.id}
                d={s.path}
                fillRule="evenodd"
                fill="var(--secondary)"
                stroke="white"
                strokeWidth="2"
                opacity={s === focus ? 1 : 0.11}
              />
            ))}
        </svg>
        {example && <MapPin size={34} aria-hidden="true" />}
      </div>
      <figcaption>
        {focus.name} ·{" "}
        {example ? t("Beispielposition", "Example pin") : t("Gemeindegebiet", "Municipal area")} ·{" "}
        <MapCredit />
      </figcaption>
    </figure>
  );
}
