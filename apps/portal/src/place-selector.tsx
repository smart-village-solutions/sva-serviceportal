import { useNavigate } from "@tanstack/react-router";
import type { MouseEventHandler, ReactNode } from "react";
import { useAreaSelection } from "./area-selection";
import type { Params, PortalView } from "./portal-result";
export function formText(form: HTMLFormElement, key: string) {
  const field = new FormData(form).get(key);
  return typeof field === "string" ? field : "";
}
export function orderedAreas(view: PortalView) {
  return Object.entries(view.areas).sort(([a, x], [b, y]) => {
    if (a === b) return 0;
    if (a === view.defaultAreaId) return -1;
    if (b === view.defaultAreaId) return 1;
    return x.localeCompare(y, "de");
  });
}
export function Button({
  children,
  onMouseDown,
}: Readonly<{ children: ReactNode; onMouseDown?: MouseEventHandler<HTMLButtonElement> }>) {
  return (
    <button onMouseDown={onMouseDown} type="submit" className="kern-btn kern-btn--primary">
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
  const { area, invalidArea, view, t, params } = useAreaSelection();
  const navigate = useNavigate({ from: "/" });
  const invalid = invalidArea || requiredLocal;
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
