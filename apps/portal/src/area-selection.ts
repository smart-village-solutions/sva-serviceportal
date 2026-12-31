import { usePortal } from "./portal-context";
export function useAreaSelection() {
  const { area, params, view, t, lang, result } = usePortal();
  return { area, params, view, t, lang, invalidArea: result.type === "invalid-area" };
}
