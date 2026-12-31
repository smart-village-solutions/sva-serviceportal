import type { Result } from "./research";

export type { Result } from "./research";
export type { Page, Params } from "./search-params";

export type PortalView = Result["view"];
export type DetailData = Extract<Result, { type: "detail" }>;
export type PageResult = Extract<Result, { type: "page" }>;
