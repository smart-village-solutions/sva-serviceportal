import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ListAccess } from "./list-access";
import { usePageResult } from "./page-result";
import type { Params } from "./portal-result";
import { publicPath } from "./public-path";
import { availablePage } from "./research";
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
  const { params, result } = usePageResult();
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
export function Rows({
  items,
}: Readonly<{ items: readonly { id: string; name: string; summary?: string }[] }>) {
  const { params, result, area, lang } = usePageResult();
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
            label={item.summary ? item.name : undefined}
            description={item.summary ? `summary-${item.id}` : undefined}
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
            {item.summary ? (
              <span className="search-hit">
                {item.name}
                <span className="service-summary" id={`summary-${item.id}`}>
                  {item.summary}
                </span>
              </span>
            ) : (
              item.name
            )}
          </Go>
          {(topicPage ||
            (result.type === "results" &&
              area !== result.view.defaultAreaId &&
              result.view.presentation.features.location)) && (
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
