import { createContext, useContext } from "react";
import type { Params, Result } from "./portal-result";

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
