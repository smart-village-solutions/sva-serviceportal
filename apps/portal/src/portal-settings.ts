import { usePortal } from "./portal-context";
export function usePortalSettings() {
  const { view, t, lang, displayDialog } = usePortal();
  return { view, t, lang, displayDialog };
}
