import { useEffect, useRef, useState } from "react";
import { applicationTarget } from "./application-target";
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
type Props = { topic: boolean; area: string; service: string; name: string; lang: "de" | "en" };

function useListAccess({ topic, area, service }: Readonly<Props>) {
  const ref = useRef<HTMLSpanElement>(null);
  const [access, setAccess] = useState<Awaited<ReturnType<typeof loadAccess>>>(null);
  useEffect(() => {
    const row = ref.current?.parentElement;
    if (!row || typeof IntersectionObserver === "undefined") return;
    const controller = new AbortController();
    const run = async () => {
      observer.disconnect();
      const value = await loadAccess({
        data: { area, service, topic },
        signal: controller.signal,
      }).catch(() => null);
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
  }, [area, service, topic]);

  return { ref, access };
}
export function ListAccess(props: Readonly<Props>) {
  const { name, lang } = props;
  const { ref, access } = useListAccess(props);
  const en = lang === "en";
  return (
    <span ref={ref} lang={lang} className="list-access">
      {access && (
        <>
          {access.intro && (
            <span className="service-summary" lang="de">
              {access.intro}
            </span>
          )}
          {access.office && (
            <span className="service-office">
              {en ? "Responsible office" : "Zuständig"} · <span lang="de">{access.office}</span>
            </span>
          )}
          {access.multipleOffices && (
            <span className="service-office">
              {en
                ? "Several responsible offices – see details"
                : "Mehrere zuständige Stellen – siehe Details"}
            </span>
          )}
          {access.fullyOnline && (
            <strong>{en ? "Fully available online" : "Vollständig online möglich"}</strong>
          )}
          {access.url && (
            <a
              href={access.url}
              target="_blank"
              rel="noopener noreferrer"
              referrerPolicy="no-referrer"
            >
              {en ? "Apply online" : "Zum Online-Antrag"} <span aria-hidden="true">↗</span>
              <span className="sr">
                {" "}
                {name} · {applicationTarget(access.url, en)} · {en ? "New tab" : "Neuer Tab"}
              </span>
            </a>
          )}
        </>
      )}
    </span>
  );
}
