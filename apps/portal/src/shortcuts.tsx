import type { ReactNode } from "react";
import { Go } from "./navigation";
import { usePortal } from "./portal-context";

const labels = {
  start: ["Startseite", "Home"],
  hilfe: ["Hilfe und Kontakt", "Help and contact"],
  suche: ["Leistung suchen", "Find a service"],
  behoerden: ["Behördenverzeichnis", "Office directory"],
} as const;
export function Shortcut({ page }: Readonly<{ page: keyof typeof labels }>) {
  const { t } = usePortal();
  const [de, en] = labels[page];
  return <Go to={page === "start" ? undefined : { page }}>{t(de, en)}</Go>;
}
export function LanguageLink({ children }: Readonly<{ children: ReactNode }>) {
  const { params, t } = usePortal();
  const language = t("English", "Deutsch");
  return (
    <Go
      to={{
        ...params,
        offset: params.page === "suche" ? undefined : params.offset,
        lang: params.lang ? undefined : "en",
      }}
      label={language}
      title={language}
    >
      {children}
    </Go>
  );
}
