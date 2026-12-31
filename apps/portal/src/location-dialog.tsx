import { useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { Remember } from "./account";
import { useAreaSelection } from "./area-selection";
import { Button, changeArea, formText, orderedAreas } from "./place-selector";
import { findAreas } from "./research";

type Suggestions = Awaited<ReturnType<typeof findAreas>>;

function useAreaSearch() {
  const sequence = useRef(0);
  const [suggestions, setSuggestions] = useState<Suggestions>();
  const [pending, setPending] = useState(false);

  function reset() {
    sequence.current++;
    setPending(false);
    setSuggestions(undefined);
  }
  async function search(q: string) {
    const current = ++sequence.current;
    setPending(true);
    setSuggestions(undefined);
    const next = await findAreas({ data: { q } }).catch(() => null);
    if (current !== sequence.current) return;
    setPending(false);
    setSuggestions(next);
  }

  return { suggestions, pending, reset, search };
}
function AreaSearch({
  title,
  search,
  reset,
}: Readonly<{ title: string; search: (q: string) => Promise<void>; reset: () => void }>) {
  const { t } = useAreaSelection();
  return (
    <search aria-label={title}>
      <form
        className="town-search stack"
        method="post"
        onSubmit={(e) => {
          e.preventDefault();
          void search(formText(e.currentTarget, "town").trim());
        }}
      >
        <label htmlFor="town">
          {t("Ort, Ortsteil oder Postleitzahl", "Town, district or postcode")}
        </label>
        <div>
          <input
            id="town"
            name="town"
            type="search"
            autoComplete="off"
            maxLength={120}
            required
            pattern=".*\S.*"
            onChange={reset}
          />
          <Button>{t("Suchen", "Search")}</Button>
        </div>
      </form>
    </search>
  );
}
function openLocation(fromOffice: boolean) {
  const dialog = document.getElementById("location-dialog");
  if (!(dialog instanceof HTMLDialogElement)) return;
  dialog.dataset.origin = fromOffice ? "office" : "header";
  dialog.showModal();
  dialog.querySelector("input")?.focus();
}

export function ChooseOfficeLocation() {
  const { t } = useAreaSelection();
  return (
    <div className="stack">
      <p>
        {t(
          "Wählen Sie Ihren Ort, um die zuständige Stelle und örtliche Angebote zu sehen.",
          "Choose your location to see the responsible office and local services.",
        )}
      </p>
      <button
        type="button"
        className="kern-btn kern-btn--primary"
        aria-haspopup="dialog"
        aria-controls="location-dialog"
        onClick={() => openLocation(true)}
      >
        <span className="kern-label">{t("Ort auswählen", "Choose location")}</span>
      </button>
    </div>
  );
}

function PlaceButton({
  selected,
  title,
  open,
}: Readonly<{ selected: string | false | undefined; title: string; open: () => void }>) {
  return (
    <button
      className={selected ? "place selected" : "place"}
      type="button"
      aria-haspopup="dialog"
      onClick={open}
    >
      {selected ? (
        <>
          {selected}
          <span className="sr">, {title}</span>
        </>
      ) : (
        title
      )}
    </button>
  );
}
export function LocationDialog() {
  const { area, params, view, t } = useAreaSelection();
  const navigate = useNavigate({ from: "/" });
  const dialog = useRef<HTMLDialogElement>(null);

  const { suggestions, pending, reset, search } = useAreaSearch();
  const selected = area !== view.defaultAreaId && view.areas[area];
  const title =
    area === view.defaultAreaId
      ? t("Ort wählen", "Choose location")
      : t("Ort ändern", "Change location");

  function choose(id: string) {
    dialog.current?.close();
    const fromOffice = dialog.current?.dataset.origin === "office";
    void navigate({ search: changeArea(params, id), hash: fromOffice ? "stelle" : "" });
  }
  return (
    <>
      <PlaceButton selected={selected} title={title} open={() => openLocation(false)} />
      <dialog
        id="location-dialog"
        ref={dialog}
        aria-labelledby="location-title"
        onClose={() => {
          reset();
          dialog.current?.querySelector("form")?.reset();
        }}
      >
        <div className="stack">
          <div className="between">
            <h2 id="location-title">{title}</h2>
            <button className="dismiss" type="button" onClick={() => dialog.current?.close()}>
              {t("Schließen", "Close")}
            </button>
          </div>
          <Remember key={area} />

          <AreaSearch title={title} search={search} reset={reset} />
          {pending ? (
            <p>
              <output>{t("Orte werden gesucht…", "Searching…")}</output>
            </p>
          ) : (
            <SuggestionsList suggestions={suggestions} choose={choose} />
          )}
        </div>
      </dialog>
    </>
  );
}
function SuggestionStatus({
  suggestions,
}: Readonly<{ suggestions: NonNullable<Suggestions> | undefined }>) {
  const { t } = useAreaSelection();
  let message = t("Verfügbare Gebiete", "Available areas");
  if (suggestions) {
    message = suggestions.items.length
      ? t("Passende Orte", "Matching locations")
      : t(
          "Kein passender Ort im Portal. Prüfen Sie Ihre Eingabe.",
          "No matching location in this portal. Check your entry.",
        );
  }
  return (
    <p>
      <output>{message}</output>
    </p>
  );
}
function SuggestionsList({
  suggestions,
  choose,
}: Readonly<{
  suggestions: Suggestions | undefined;
  choose: (id: string) => void;
}>) {
  const { view, t } = useAreaSelection();
  if (suggestions === null)
    return (
      <p role="alert">
        {t(
          "Ortssuche gerade nicht verfügbar. Versuchen Sie es erneut.",
          "Location search is unavailable. Try again.",
        )}
      </p>
    );
  const options =
    suggestions?.items ??
    orderedAreas(view).map(([id, name]) => ({ id, name, kind: "", parent: "" }));
  return (
    <>
      <SuggestionStatus suggestions={suggestions} />
      {suggestions?.truncated && (
        <p>{t("Bitte grenzen Sie Ihre Suche ein.", "Please narrow your search.")}</p>
      )}
      <div className="town-options" lang="de">
        {options.map(({ id, name, kind, parent }) => (
          <button key={id} type="button" onClick={() => choose(id)}>
            <strong>{name}</strong>
            {(kind || parent) && <span>{[kind, parent].filter(Boolean).join(" · ")}</span>}
          </button>
        ))}
      </div>
    </>
  );
}
