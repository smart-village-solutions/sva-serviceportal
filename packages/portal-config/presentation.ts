import havelland from "./havelland-presentation.json" with { type: "json" };

type Localized = { de: string; en: string };
type Faq = { id: string; question: Localized; answer: Localized };
type Options = {
  neurabot?: { name: string; id: string };
  hero?: string;
  logo?: string;
  crest?: string;
  headline?: Localized;
  intro?: Localized;
  region?: Localized;
  languages?: ("de" | "en")[];
  faq?: Faq[];
  topicRoots?: typeof havelland.topicRoots;
  features?: Partial<typeof havelland.features>;
};
type Portal = {
  branding: { primary: string; secondary: string; action?: string; accent: string; font: string };
  navigation: (string | { serviceId: string; label: Localized })[];
  presentation?: Options;
  help: Localized;
  locationPolicy: string;
};

const fonts: Record<string, string> = {
  system: "system-ui, sans-serif",
  lato: "Lato, system-ui, sans-serif",
  "fira-sans": '"Fira Sans", system-ui, sans-serif',
};
function luminance(color: string) {
  if (!/^#[\da-f]{6}$/i.test(color)) throw new Error("Farbwert ungültig");
  const channel = (start: number) => {
    const c = Number.parseInt(color.slice(start, start + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}
function palette({ primary, secondary, action = primary, accent, font }: Portal["branding"]) {
  if (!Object.hasOwn(fonts, font)) throw new Error("Schriftart nicht freigegeben");
  for (const color of [primary, secondary]) {
    if ((luminance("#e0eff8") + 0.05) / (luminance(color) + 0.05) < 4.5)
      throw new Error("Unzureichender Farbkontrast");
  }
  if (1.05 / (luminance(action) + 0.05) < 4.5)
    throw new Error("Unzureichender Kontrast der Aktionsfarbe zu Weiß");
  const fallback = luminance(accent) > 0.179 ? "#000" : "#fff";
  const accentText =
    (luminance(accent) + 0.05) / (luminance(primary) + 0.05) >= 4.5 ? primary : fallback;
  return { primary, secondary, action, accent, accentText, font: fonts[font] };
}
function switches(portal: Portal, config: Options) {
  const flags = config.features ?? {};
  const location = flags.location ?? true;
  if (!location && portal.locationPolicy === "before-search")
    throw new Error("Ortspflicht erfordert Ortswahl");
  return {
    location,
    theme: flags.theme ?? true,
    map: location && (flags.map ?? true),
    topics: flags.topics ?? true,
    popular: flags.popular ?? true,
    offices: flags.offices ?? true,
  };
}

function visibleNavigation(
  navigation: Portal["navigation"],
  features: ReturnType<typeof switches>,
) {
  const links = navigation.filter((key) => typeof key !== "string");
  if (new Set(links.map((x) => x.serviceId)).size !== links.length)
    throw new Error("Doppelte Leistungsreferenz");
  return navigation.filter(
    (key) =>
      typeof key !== "string" ||
      !Object.hasOwn(features, key) ||
      features[key as keyof typeof features],
  );
}

// Die strukturelle Prüfung gegen config.json erfolgt vor dem Auflösen der Medien.
export function presentation(input: unknown, preview: boolean) {
  const portal = input as Portal;
  const config = portal.presentation ?? {};
  const faq = config.faq ?? [];
  if (new Set(faq.map((row) => row.id)).size !== faq.length)
    throw new Error("Doppelte FAQ-Kennung");
  const topicRoots = config.topicRoots ?? havelland.topicRoots;
  if (topicRoots.privat === topicRoots.unternehmen) throw new Error("Identische Themenwurzeln");
  const features = switches(portal, config);
  const languages: ("de" | "en")[] = config.languages ?? ["de", "en"];
  const navigation = visibleNavigation(portal.navigation, features);
  return {
    ...palette(portal.branding),
    features,
    languages,
    topicRoots,
    faq,
    navigation,
    neurabot: config.neurabot ?? null,
    hero: config.hero ?? "",
    logo: config.logo ?? "",
    crest: config.crest ?? "",
    region: config.region ?? (preview ? havelland.region : null),
    headline: config.headline ?? havelland.headline,
    intro: config.intro ?? havelland.intro,
    help: preview ? null : portal.help,
  };
}
