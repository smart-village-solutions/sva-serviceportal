import { createFileRoute, redirect, useRouterState } from "@tanstack/react-router";
import { useEffect, useMemo, useRef } from "react";
import { AccountNotice } from "../account";
import { Chat } from "../chat";
import { PendingCatalog } from "../directory";
import { HeaderTools } from "../header-tools";
import { LocationDialog } from "../location-dialog";
import { Go } from "../navigation";
import { PersonalProvider } from "../personal";
import { PortalBranding } from "../portal-branding";
import { Context, usePortal } from "../portal-context";
import type { Page, Params, Result } from "../portal-result";
import { loadPortal, sameCatalogContext, trackLetter } from "../research";
import { parseSearch } from "../search-params";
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
function pendingCatalog(target: Params | undefined, params: Params, result: Result) {
  return target &&
    sameCatalogContext(params, target) &&
    result.type !== "required" &&
    result.type !== "invalid-area"
    ? target
    : undefined;
}
function useNavigationFocus() {
  const main = useRef<HTMLElement>(null);
  const path = useRouterState({ select: (s) => s.resolvedLocation?.href });
  const previous = useRef(path);
  useEffect(() => {
    if (path && previous.current && previous.current !== path) {
      if (window.location.hash === "#stelle")
        main.current?.querySelector<HTMLElement>("#stelle")?.focus();
      else if (!window.location.hash) main.current?.focus({ preventScroll: true });
    }
    previous.current = path;
  }, [path]);
  return main;
}
function useNavigationProgress(params: Params, result: Result) {
  const pending = useRouterState({ select: (s) => s.isLoading });
  const target = useRouterState({ select: (s) => (s.isLoading ? s.location.search : undefined) });
  const preview = pendingCatalog(target, params, result);
  const catalog = !!preview;
  const busy = pending && !catalog;
  useEffect(() => {
    if (catalog) window.scrollTo({ top: 0, behavior: "instant" });
  }, [catalog]);
  return { target, preview, busy };
}
function Portal() {
  const params = Route.useSearch();
  const t = (de: string, en: string) => (params.lang ? en : de);
  const result = Route.useLoaderData();
  useEffect(() => trackLetter(params, result), [params, result]);
  const displayDialog = useRef<HTMLDialogElement>(null);
  const main = useNavigationFocus();
  const { target, preview, busy } = useNavigationProgress(params, result);

  const context = useMemo(() => ({ params, result, displayDialog }), [params, result]);
  const header = useMemo(
    () => ({ ...context, params: target ?? context.params }),
    [target, context],
  );
  let body = <Content />;
  if (preview) body = <PendingCatalog letter={preview.letter} />;
  else if (busy && result.type === "detail")
    body = <p>{t("Die Auskunft wird aktualisiert…", "Updating service information…")}</p>;
  return (
    <Context.Provider value={context}>
      <PersonalProvider key={result.view.portalId}>
        <Statistics />
        <PortalBranding />
        <a className="skip" href="#inhalt">
          {t("Zum Inhalt", "Skip to content")}
        </a>
        <Context.Provider value={header}>
          <Header />
        </Context.Provider>
        {busy && <output className="loading">{t("Wird geladen…", "Loading…")}</output>}
        <main className="wrap" id="inhalt" tabIndex={-1} ref={main} aria-busy={busy} inert={busy}>
          {body}
        </main>
        <Footer />
      </PersonalProvider>
    </Context.Provider>
  );
}
function RegionBar() {
  const { area, view, lang, t } = usePortal();
  const config = view.presentation;
  return (
    <div className="region">
      <div className="wrap">
        {(!config.features.location || area === view.defaultAreaId) && (
          <span>
            {area === view.defaultAreaId ? t("Gebiet", "Region") : t("Ort", "Location")}:{" "}
            {area === view.defaultAreaId && config.region
              ? config.region[lang]
              : (view.areas[area] ?? "–")}
          </span>
        )}
        {config.features.location && <LocationDialog key={area} />}
        <Chat key={view.portalId} />
      </div>
    </div>
  );
}
function Header() {
  const { t, lang, view, params } = usePortal();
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
      <AccountNotice />
      <RegionBar />
    </header>
  );
}
function FooterLink({
  url,
  page,
  children,
}: Readonly<{
  url?: string;
  page?: "impressum" | "datenschutz" | "barrierefreiheit";
  children: string;
}>) {
  if (url)
    return (
      <a href={url} rel="noreferrer">
        {children}
      </a>
    );
  return page ? <Go to={{ page }}>{children}</Go> : null;
}
function Footer() {
  const { t, view, lang } = usePortal();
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
      </div>
    </footer>
  );
}
