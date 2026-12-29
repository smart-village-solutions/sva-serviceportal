import { useEffect, useRef, useState } from "react";
import { loadAccess } from "./research";

// Pro Tab höchstens zwei sichtbare Treffer gleichzeitig ergänzen.
const queue = new Set<() => Promise<void>>();
let active = 0;
function drain() {
  while (active < 2 && queue.size) {
    const next = queue.values().next().value;
    if (!next) return;
    queue.delete(next);
    active++;
    void next().finally(() => {
      active--;
      drain();
    });
  }
}
type Props = { area: string; service: string; name: string; lang: "de" | "en" };
export function ListAccess({ area, service, name, lang }: Props) {
  const ref = useRef<HTMLSpanElement>(null);
  const [access, setAccess] = useState<Awaited<ReturnType<typeof loadAccess>>>(null);
  useEffect(() => {
    const row = ref.current?.parentElement;
    if (!row || typeof IntersectionObserver === "undefined") return;
    const controller = new AbortController();
    const run = async () => {
      observer.disconnect();
      const value = await loadAccess({ data: { area, service }, signal: controller.signal }).catch(
        () => null,
      );
      if (!controller.signal.aborted) setAccess(value);
    };
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) {
        queue.add(run);
        drain();
      } else queue.delete(run);
    });
    observer.observe(row);
    return () => {
      observer.disconnect();
      queue.delete(run);
      controller.abort();
    };
  }, [area, service]);
  const en = lang === "en";
  return (
    <span ref={ref} lang={lang} className="list-access">
      {access && (
        <>
          {access.fullyOnline && (
            <strong>{en ? "Fully available online" : "Vollständig online möglich"}</strong>
          )}
          <a
            href={access.url}
            target="_blank"
            rel="noopener noreferrer"
            referrerPolicy="no-referrer"
          >
            {en ? "Apply online" : "Zum Online-Antrag"} <span aria-hidden="true">↗</span>
            <span className="sr">
              {" "}
              {name} · {en ? "External service, new tab" : "Externer Dienst, neuer Tab"}
            </span>
          </a>
        </>
      )}
    </span>
  );
}
