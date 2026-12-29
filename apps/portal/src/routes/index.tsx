import { createFileRoute, redirect, useRouterState } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { PendingCatalog } from "../directory";
import { HeaderTools } from "../header-tools";
import { LocationDialog } from "../location-dialog";
import { Context, Go, usePortal } from "../navigation";
import { PortalBranding } from "../portal-branding";
import { loadPortal, type Page, parseSearch, trackLetter } from "../research";
import { seoHead, statusOf } from "../seo";
import { Statistics } from "../statistics";
import { Content } from "../views";

export const Route = createFileRoute("/")({
  validateSearch: parseSearch,
  gcTime: 0,
  loaderDeps: ({ search }) => search,
  loader: async ({ deps }) => {
    const data = await loadPortal(deps);
    if (deps.lang && !data.view.presentation.languages.includes("en"))
      throw redirect({
        to: "/",
        search: { ...deps, lang: undefined, publicPath: undefined },
        replace: true,
      });
    return data;
  },
  head: ({ loaderData, match }) =>
    loaderData
      ? seoHead(loaderData, match.search)
      : { meta: [{ name: "robots", content: "noindex" }] },
  headers: ({ loaderData }) => ({
    "X-Portal-Status": String(loaderData ? statusOf(loaderData) : 503),
  }),
  component: Portal,
  errorComponent: () => (
    <main className="wrap">
      <h1>Portal vorübergehend nicht verfügbar</h1>
      <a href="/">Erneut versuchen</a>
    </main>
  ),
});
function Portal() {
  const params = Route.useSearch();
  const result = Route.useLoaderData();
  useEffect(() => trackLetter(params, result), [params, result]);
  const displayDialog = useRef<HTMLDialogElement>(null);
  const main = useRef<HTMLElement>(null);
  const pending = useRouterState({ select: (s) => s.isLoading });
  const target = useRouterState({ select: (s) => (s.isLoading ? s.location.search : undefined) });
  const catalog =
    target?.page === "az" &&
    !target.service &&
    target.area === params.area &&
    target.lang === params.lang &&
    result.type !== "required" &&
    result.type !== "invalid-area";
  useEffect(() => {
    if (catalog) window.scrollTo({ top: 0, behavior: "instant" });
  }, [catalog]);
  const path = useRouterState({ select: (s) => s.resolvedLocation?.href });
  const previous = useRef(path);
  useEffect(() => {
    if (path && previous.current && previous.current !== path && !window.location.hash)
      main.current?.focus({ preventScroll: true });
    previous.current = path;
  }, [path]);
  return (
    <Context.Provider value={{ params, result, displayDialog }}>
      <Statistics />
      <PortalBranding />
      <a className="skip" href="#inhalt">
        {params.lang ? "Skip to content" : "Zum Inhalt"}
      </a>
      <Context.Provider value={{ params: target ?? params, result, displayDialog }}>
        <Header />
      </Context.Provider>
      {result.view.testStage && !result.fixture && (
        <div className="wrap" role="note">
          <strong>
            {params.lang
              ? "Test portal · Not yet approved for official use"
              : "Testbetrieb · Noch nicht für die amtliche Nutzung freigegeben"}
          </strong>
        </div>
      )}
      {pending && !catalog && (
        <div role="status" className="loading">
          {params.lang ? "Loading…" : "Wird geladen…"}
        </div>
      )}
      <main
        className="wrap"
        id="inhalt"
        tabIndex={-1}
        ref={main}
        aria-busy={pending && !catalog}
        inert={pending && !catalog}
      >
        {catalog ? (
          <PendingCatalog letter={target.letter} />
        ) : pending && result.type === "detail" ? (
          <p>{params.lang ? "Updating service information…" : "Die Auskunft wird aktualisiert…"}</p>
        ) : (
          <Content />
        )}
      </main>
      <Footer />
    </Context.Provider>
  );
}
function Header() {
  const { t, lang, view, params, area } = usePortal();
  const config = view.presentation;
  const choices: Record<string, [Page, string, string]> = {
    search: ["suche", t("Leistung suchen", "Find a service"), t("Suche", "Search")],
    az: ["az", t("Leistungen A–Z", "Services A–Z"), "A–Z"],
    map: ["karte", t("Karte", "Map"), ""],
    offices: ["behoerden", t("Behörden", "Offices"), ""],
    help: ["hilfe", t("Hilfe", "Help"), ""],
  };
  const links = config.navigation.map((key) => (typeof key === "string" ? choices[key] : key));
  return (
    <header>
      <div className="wrap mast">
        <Go className="brand">
          {config.logo && <img src={config.logo} alt="" className="portal-mark" />}
          <span>{view.localized.name[lang]}</span>
        </Go>
        <nav aria-label={t("Hauptnavigation", "Main navigation")}>
          {links.map((link) => {
            if (!link) return null;
            if ("serviceId" in link)
              return (
                <Go key={link.serviceId} to={{ service: link.serviceId }}>
                  {link.label[lang]}
                </Go>
              );
            const [page, title, short] = link;
            return (
              <Go to={{ page }} key={page} className={params.page === page ? "active" : undefined}>
                {short ? (
                  <>
                    <span className="wide">{title}</span>
                    <span className="compact">{short}</span>
                  </>
                ) : (
                  title
                )}
              </Go>
            );
          })}
        </nav>
        <HeaderTools />
      </div>
      <div className="region">
        <div className="wrap">
          <span>
            {area === view.defaultAreaId ? t("Gebiet", "Region") : t("Ort", "Location")}:{" "}
            {area === view.defaultAreaId && config.region
              ? config.region[lang]
              : (view.areas[area] ?? "–")}
          </span>
          {config.features.location && <LocationDialog key={area} />}
        </div>
      </div>
    </header>
  );
}
function FooterLink({
  url,
  page,
  children,
}: {
  url?: string;
  page?: "impressum" | "datenschutz" | "barrierefreiheit";
  children: string;
}) {
  if (url)
    return (
      <a href={url} rel="noreferrer">
        {children}
      </a>
    );
  return page ? <Go to={{ page }}>{children}</Go> : null;
}
function Footer() {
  const { t, view, lang, result } = usePortal();
  const links = view.footerLinks;
  return (
    <footer>
      <div className="wrap stack">
        <strong className="footer-title">
          {view.presentation.crest && (
            <img className="portal-mark" alt="" src={view.presentation.crest} />
          )}
          {view.localized.footer[lang]}
        </strong>
        <nav aria-label={t("Informationen", "Information")}>
          <FooterLink url={links.homepage}>Homepage</FooterLink>
          <FooterLink url={links.contact}>{t("Kontakt", "Contact")}</FooterLink>
          <FooterLink url={links.imprint} page="impressum">
            {t("Impressum", "Legal notice")}
          </FooterLink>
          <FooterLink url={links.privacy} page="datenschutz">
            {t("Datenschutz", "Privacy")}
          </FooterLink>
          <FooterLink url={links.accessibility} page="barrierefreiheit">
            {t("Barrierefreiheit", "Accessibility")}
          </FooterLink>
          <span className="license-links">
            <a href="https://github.com/smart-village-solutions/sva-serviceportal" rel="noreferrer">
              {t("Lizenz", "Licence")}
            </a>{" "}
            (<a href="/EUPL-1.2.txt">EUPL-1.2</a>)
          </span>
        </nav>
        {result.fixture && (
          <small>
            {t(
              "Vorschau mit Beispieldaten · keine amtliche Auskunft",
              "Preview with sample data · no official information",
            )}
          </small>
        )}
      </div>
    </footer>
  );
}
