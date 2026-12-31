import type { DetailData } from "./portal-result";

export type ServiceSection = DetailData["sections"][number];
const metaKeys = new Set(["URHEBER", "FREIGABE", "FREIGABEDATUM"]);
function isMetadata(section: ServiceSection) {
  return metaKeys.has(section.key.split("-")[0] ?? "");
}
const sectionKeys = new Map([
  ["Kosten", ["GEBUEHREN", "KOSTEN"]],
  ["Fristen", ["FRISTEN", "FRIST"]],
  ["Bearbeitungsdauer", ["BEARBEITUNGSDAUER"]],
  ["Unterlagen", ["WASMITBRINGEN"]],
]);
function groupSections(sections: ServiceSection[]) {
  const grouped: (ServiceSection & { supplement?: ServiceSection })[] = [];
  for (const section of sections) {
    const keys = sectionKeys.get(section.key.split("-")[0] ?? "");
    const match =
      section.entries.length &&
      grouped.find(
        (s) =>
          !s.supplement &&
          !s.entries.length &&
          s.localArea === section.localArea &&
          s.lang === section.lang &&
          keys?.includes(s.key.split("-")[0] ?? ""),
      );
    if (match) match.supplement = section;
    else grouped.push({ ...section });
  }
  return grouped;
}

const priorities = [
  ["TEASER", "KURZTEXT", "LLGBESCHREIBUNG", "Volltext", "Beschreibung"],
  ["VORAUSSETZUNG", "Voraussetzungen"],
  ["WASMITBRINGEN", "Unterlagen", "Erforderliche Unterlagen"],
  ["GEBUEHREN", "KOSTEN", "Kosten", "Gebühren"],
  ["FRIST", "FRISTEN", "Fristen"],
  ["BEARBEITUNGSDAUER", "Bearbeitungsdauer"],
  ["VERFAHRENSABLAUF", "Verfahrensablauf", "Ablauf"],
  ["WEITEREINFO"],
  ["RECHTSGRUNDLAGE", "Rechtsgrundlagen", "Rechtsgrundlage"],
  ["RECHTSBEHELF"],
];
const ranks = new Map(
  priorities.flatMap((keys, index) => keys.map((key) => [key, index] as const)),
);
function priority({ key }: ServiceSection) {
  return ranks.get(key.split("-")[0] ?? "") ?? ranks.get("WEITEREINFO") ?? priorities.length;
}

export function organizeSections(source: ServiceSection[]) {
  const metadata = source.filter(isMetadata);
  // Bestehende Sprungziele bleiben auch nach dem Sortieren bei ihrer Gruppe.
  const ordered = groupSections(source.filter((s) => !isMetadata(s)))
    .map((section, index) => ({ ...section, anchor: `abschnitt-${index + 1}` }))
    .sort((a, b) => priority(a) - priority(b));
  type Block = (typeof ordered)[number];
  const sections: (Block & { fees?: Block[] })[] = [];
  for (const block of ordered) {
    if (priority(block) !== ranks.get("Kosten")) {
      sections.push(block);
      continue;
    }
    const group = sections.find((s) => s.fees && s.lang === block.lang);
    if (group?.fees) group.fees.push(block);
    else sections.push({ ...block, title: block.lang === "en" ? "Fees" : "Kosten", fees: [block] });
  }
  return { metadata, sections };
}
