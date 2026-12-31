import { useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { usePortalSettings } from "./portal-settings";

export function Retry({ wait, run }: Readonly<{ wait: number; run?: () => Promise<void> }>) {
  const { t } = usePortalSettings();
  const router = useRouter();
  const [remaining, setRemaining] = useState(wait);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!remaining) return;
    const timer = setTimeout(() => setRemaining((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [remaining]);
  async function retry() {
    setPending(true);
    setFailed(false);
    try {
      if (run) await run();
      else await router.invalidate();
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="stack">
      {failed && <p role="alert">{t("Erneuter Abruf fehlgeschlagen.", "Retry failed.")}</p>}
      <button type="button" className="dismiss" disabled={pending || remaining > 0} onClick={retry}>
        {pending ? t("Wird geladen…", "Loading…") : t("Erneut versuchen", "Try again")}
        {remaining > 0 && ` (${remaining} s)`}
      </button>
    </div>
  );
}
