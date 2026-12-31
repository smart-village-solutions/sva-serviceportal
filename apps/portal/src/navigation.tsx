import { Link, useNavigate } from "@tanstack/react-router";
import { createContext, type ReactNode, useContext } from "react";
import { ListAccess } from "./list-access";
import { publicPath } from "./public-path";
import { availablePage, type Params, type Result } from "./research";

type PageState = {
  displayDialog: React.RefObject<HTMLDialogElement | null>;
  params: Params;
  result: Result;
};
export const Context = createContext<PageState | null>(null);
export function usePortal() {
  const state = useContext(Context);
  if (!state) throw new Error("Portal fehlt");
  const { params, result } = state;
  const lang: "de" | "en" = params.lang ?? "de";
  const t = (de: string, en: string) => (lang === "en" ? en : de);
  return { ...state, t, lang, view: result.view, area: result.area };
}
export function formText(form: HTMLFormElement, key: string) {
  const field = new FormData(form).get(key);
  return typeof field === "string" ? field : "";
}
export function orderedAreas(view: Result["view"]) {
  return Object.entries(view.areas).sort(([a, x], [b, y]) => {
    if (a === b) return 0;
    if (a === view.defaultAreaId) return -1;
    if (b === view.defaultAreaId) return 1;
    return x.localeCompare(y, "de");
  });
}
export function Go({
  to = {},
  children,
  className,
  label,
  description,
  title,
}: Readonly<{
  to?: Params;
  children: ReactNode;
  className?: string;
  label?: string;
  description?: string;
  title?: string;
}>) {
  const { params, result } = usePortal();
  if (!availablePage(result.view, to.page)) return null;
  const search: Params = {
    lang: params.lang,
    area: params.area && Object.hasOwn(result.view.areas, params.area) ? params.area : undefined,
    ...to,
  };
  if (params.publicPath && !search.ref && !search.service)
    search.publicPath = publicPath(result.view, search);
  return (
    <Link
      to="/"
      search={search}
      className={className}
      aria-label={label}
      aria-describedby={description}
      title={title}
    >
      {children}
    </Link>
  );
}
export function Button({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <button type="submit" className="kern-btn kern-btn--primary">
      <span className="kern-label">{children}</span>
    </button>
  );
}

export function changeArea(params: Params, area: string): Params {
  return {
    ...params,
    area,
    office: undefined,
    offset: undefined,
    letter: params.page === "behoerden" ? undefined : params.letter,
    publicPath: undefined,
  };
}
export function PlaceSelector({ requiredLocal = false }: Readonly<{ requiredLocal?: boolean }>) {
  const { area, result, view, t, params } = usePortal();
  const navigate = useNavigate({ from: "/" });
  const invalid = result.type === "invalid-area" || requiredLocal;
  const selector = (
    <select
      id="ort"
      name="area"
      aria-label={t("Ort", "Location")}
      required
      key={area}
      defaultValue={invalid ? "" : area}
    >
      {invalid && (
        <option disabled value="">
          {t("Ort auswählen", "Select location")}
        </option>
      )}
      {orderedAreas(view)
        .filter(([id]) => !requiredLocal || id !== view.defaultAreaId)
        .map(([v, s]) => (
          <option key={v} value={v}>
            {s}
          </option>
        ))}
    </select>
  );
  return (
    <form
      className="picker"
      onSubmit={(e) => {
        e.preventDefault();
        void navigate({
          search: changeArea(params, formText(e.currentTarget, "area")),
        });
      }}
    >
      <label htmlFor="ort">
        {t("Ort", "Location")}
        {selector}
      </label>
      <Button>{t("Ort übernehmen", "Use location")}</Button>
    </form>
  );
}
export function Rows({ items }: Readonly<{ items: readonly { id: string; name: string }[] }>) {
  const { params, result, area, view, lang } = usePortal();
  const topicPage = params.page === "privat" || params.page === "unternehmen";
  return (
    <ul
      className={topicPage ? "rows service-tiles" : "rows"}
      lang={result.type === "results" && params.lang ? "en" : "de"}
    >
      {items.map((item) => (
        <li key={item.id}>
          <Go
            className="row"
            to={{
              page: params.page === "az" || topicPage ? params.page : undefined,
              topic: topicPage ? params.topic : undefined,
              letter: params.letter,
              service: item.id,
              publicPath:
                !topicPage && !params.ref && params.page !== "az"
                  ? publicPath(
                      result.view,
                      { area: params.area, lang: params.lang, service: item.id },
                      item.name,
                    )
                  : undefined,
              ref: params.ref,
              offset: params.offset,
            }}
          >
            {item.name}
          </Go>
          {(topicPage ||
            (result.type === "results" &&
              area !== view.defaultAreaId &&
              view.presentation.features.location)) && (
            <ListAccess
              key={`${area}:${topicPage}`}
              topic={topicPage}
              area={area}
              service={item.id}
              name={item.name}
              lang={lang}
            />
          )}
        </li>
      ))}
    </ul>
  );
}
