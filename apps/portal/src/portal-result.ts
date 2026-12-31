import type { Result } from "./research";
import type { Page, Params } from "./search-params";

export type { Page, Params, Result };

export type PortalView = Result["view"];
export type DetailData = Extract<Result, { type: "detail" }>;
export type PageResult = Extract<Result, { type: "page" }>;
