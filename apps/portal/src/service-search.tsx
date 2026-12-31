import { useNavigate } from "@tanstack/react-router";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import { Button, formText } from "./place-selector";
import { usePortal } from "./portal-context";
import { findInitials, recall, remember } from "./research";

function useSuggestions(text: string) {
  const { area, lang } = usePortal();
  const prefix = text.trim().toLocaleUpperCase(lang);
  const letter = prefix.length >= 3 ? prefix[0] : "";
  const [response, setResponse] = useState<{ letter: string; titles: string[] }>();
  useEffect(() => {
    if (!letter || !/^[A-ZÄÖÜ]$/.test(letter) || response?.letter === letter) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void findInitials({ data: { area, letter, language: lang }, signal: controller.signal })
        .then((titles) => {
          if (!controller.signal.aborted) setResponse({ letter, titles });
        })
        .catch(() => {});
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [area, lang, letter, response?.letter]);
  if (!letter || response?.letter !== letter) return [];
  return response.titles
    .filter((title) => title.toLocaleUpperCase(lang).startsWith(prefix))
    .slice(0, 6);
}

function nextOption(index: number, count: number, down: boolean) {
  if (down) return (index + 1) % count;
  return index <= 0 ? count - 1 : index - 1;
}

function SearchField() {
  const { t, params } = usePortal();
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(() => recall(params.ref));
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(-1);
  const options = useSuggestions(open ? text : "");
  const visible = options.length > 0;
  const active = options[index];
  const activeId = active ? `service-option-${index}` : undefined;
  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: "nearest" });
  }, [activeId]);
  function close() {
    setOpen(false);
    setIndex(-1);
  }
  function choose(title: string) {
    setText(title);
    input.current?.focus();
    close();
  }
  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape" && open) {
      event.preventDefault();
      close();
    } else if (event.key === "Enter" && active) {
      event.preventDefault();
      choose(active);
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (text.trim().length < 3) return;
      event.preventDefault();
      setOpen(true);
      if (!visible) return;
      setIndex(nextOption(index, options.length, event.key === "ArrowDown"));
    }
  }
  return (
    <div className="kern-form-input">
      <label htmlFor="anliegen" className="kern-label">
        {t("Ihr Anliegen", "Your request")}
      </label>
      <div className="search-field">
        <input
          ref={input}
          className="kern-form-input__input"
          type="search"
          role="combobox"
          id="anliegen"
          name="q"
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={visible}
          aria-controls="service-suggestions"
          aria-activedescendant={activeId}
          value={text}
          onChange={(event) => {
            setText(event.currentTarget.value);
            setOpen(true);
            setIndex(-1);
          }}
          onFocus={() => setOpen(true)}
          onBlur={close}
          onKeyDown={onKeyDown}
          maxLength={120}
          required
          pattern=".*\S.*"
          placeholder={t("Suchbegriff eingeben", "Enter a search term")}
        />
        <div
          className="search-options"
          id="service-suggestions"
          role="listbox"
          aria-label={t("Suchvorschläge", "Search suggestions")}
          hidden={!visible}
        >
          {options.map((title, i) => (
            <button
              type="button"
              tabIndex={-1}
              className="search-option"
              key={title}
              id={`service-option-${i}`}
              role="option"
              aria-selected={i === index}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(title)}
            >
              {title}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Search() {
  const { t, params, area, lang } = usePortal();
  const navigate = useNavigate({ from: "/" });
  return (
    <search aria-label={t("Leistung suchen", "Search services")}>
      <form
        className="search"
        method="post"
        onMouseDown={(event) => {
          // Ein Blur würde mobil vor dem Klick die Liste schließen und den Suchbutton verschieben.
          if (
            event.target instanceof Element &&
            event.target.closest("button[type=submit]") &&
            event.currentTarget.querySelector('[aria-expanded="true"]')
          )
            event.preventDefault();
        }}
        onSubmit={(event) => {
          event.preventDefault();
          const text = formText(event.currentTarget, "q").trim();
          if (text)
            void navigate({
              search: { area: params.area, lang: params.lang, page: "suche", ref: remember(text) },
            });
        }}
      >
        <SearchField key={JSON.stringify([area, lang, params.ref])} />
        <Button>{t("Suchen", "Search")}</Button>
      </form>
    </search>
  );
}
