# Architektur und Anfrageweg

Die [Produktgrenze](decisions/0001-rechercheportal.md) trennt öffentliche Recherche und externe Antragstellung. Der [Docker-Build](../../Dockerfile) erzeugt eine Anwendung mit statischem Client und TanStack-Server. Dieselbe Anwendung kann mit einem oder mehreren Portalpaketen laufen. Die folgende Beschreibung gilt für den implementierten Dateibetrieb D1.

```text
Browser → Nginx (TLS 8443) → Node (3000) → TanStack Start → SVA-BUS (HTTPS)
                               │
                               ├─ /state, /policy, /run/portal-keys (lesend)
                               └─ /profiles (optional, SQLite)

Prometheus → Node (9090) ← Status des Referenzlaufs aus /monitor
```

Der optionale Edge-Router erreicht Nginx intern auf 8080. Die lokale Vite-Vorschau umgeht Nginx und die Node-Laufzeit aus dem Image. Für TLS, Containerrechte und die Trennung von Verwaltungsport und Anwendung ist die [Containerprobe](../development/operations.md) maßgeblich.

## Der Weg einer Anfrage

1. [Nginx](../../ops/nginx.conf) vergleicht bei TLS den Servernamen mit dem Host, sperrt Betriebswege und reicht den Host weiter. Die [Node-Laufzeit](../../apps/portal/runtime.mjs) prüft den Host vor der Auslieferung statischer Dateien. Fehlt ein verwendbarer Portalstand, folgt 503. Eine unbekannte Domain erhält bei geladener Konfiguration 421.
2. [server.ts](../../apps/portal/src/server.ts) bindet dynamische Anfragen mit `withRegistry` an einen Stand. [registry.server.ts](../../apps/portal/src/registry.server.ts) bestimmt aus der Domain die öffentliche Sicht, die primäre Adresse, den Schlüssel für den BUS-Zugang und die Freigabe zur Indexierung. Weiterleitungsheader wählen kein Portal aus.
3. [search-params.ts](../../apps/portal/src/search-params.ts) definiert die zulässigen Suchparameter. [research.ts](../../apps/portal/src/research.ts) nutzt dasselbe Schema wie die Route und koordiniert Suche, Katalog und Detailansichten über TanStack-Serverfunktionen. Portal, ausgewähltes Gebiet und Sitz einer zuständigen Stelle sind getrennte Größen. Für die Ortspflicht sind Portalregel und Anfrageart maßgeblich. Das Kreisgebiet allein belegt keine örtliche Zuständigkeit.
4. Bei Leistungsdetails lädt `readService` zuerst die Leistung. Danach laufen Stellen, Formulare und [örtlicher Kontext](../../apps/portal/src/service-context.server.ts) parallel. `readOffices` und `readForms` melden Teilfehler separat. Bei einer fehlenden Stelle zuerst zwischen leerer Antwort, fehlendem Ortskontext und Transportfehler unterscheiden. Die [Sperrliste](../../apps/portal/src/blocked-targets.server.ts) filtert externe Ziele bei der Aufbereitung.
5. [policy.server.ts](../../apps/portal/src/policy.server.ts) setzt die Browserrichtlinie für gerenderte Seiten. `finish` überführt den internen Header `X-Portal-Status` in den HTTP-Status und entfernt ihn. Bei Fehleranalysen Status und gerenderten Inhalt gemeinsam prüfen.

## Sonderwege vor dem Seitenrendering

| Pfad | Zuständiger Code | Besonderheit |
| --- | --- | --- |
| `/einstieg` | [entry.server.ts](../../apps/portal/src/entry.server.ts) | [Formularübergabe](../development/external-entry.md) mit POST und 303 auf den Portalpfad |
| `/auth/*` | [login.server.ts](../../apps/portal/src/login.server.ts) und [profile.server.ts](../../apps/portal/src/profile.server.ts) | Nur hier reicht die Node-Laufzeit das Sitzungscookie `__Host-portal` weiter |
| `/_usage` | [monitoring.server.ts](../../apps/portal/src/monitoring.server.ts) | Anonyme Ereigniszähler |
| `/portal-assets/*`, `/office-map/*` | [server.ts](../../apps/portal/src/server.ts) und [office-map.server.ts](../../apps/portal/src/office-map.server.ts) | Paketbilder und separat schaltbare Straßenkarte |
| `/robots.txt`, `/llms.txt`, `/sitemap.xml` | [discovery.server.ts](../../apps/portal/src/discovery.server.ts) | [Indexierung](decisions/0005-auffindbarkeit.md) je Portal und Betriebsstufe |

## Zustand und Lebensdauer

- **Pakete** · Die [CLI](../../scripts/portal-config.ts) prüft die komplette Quelle. [state.ts](../../packages/portal-config/state.ts) schreibt einen Stand mit Prüfsumme und ersetzt danach `active.json` atomar. Bei geändertem Dateiknoten oder Änderungszeitpunkt lädt der Prozess neu. `AsyncLocalStorage` hält den Stand für die laufende dynamische Anfrage fest. [Fehler und Rücknahme](../development/file-operation.md#aktualisieren-und-zurücknehmen).
- **BUS** · Der [Adapter](../../packages/bus/src/index.server.ts) bleibt serverseitig. Die [Konfiguration](../../packages/bus/src/config.server.ts) wählt den Betriebsmodus. Der [Client](../../packages/bus/src/client.server.ts) bündelt Katalog-, Behörden- und Leistungsabfragen. Der [Transport](../../packages/bus/src/transport.server.ts) übernimmt HTTP, Zeitlimits und Fehlerzuordnung. [concurrentReads](../../apps/portal/src/concurrent-reads.server.ts) bindet den Speicher an das jeweilige Portalobjekt. Methode und Argumente unterscheiden Abrufe darin. Freie Leistungssuchen und freie Ortssuchen umgehen diesen Cache. [Fristen und Fehlerverhalten](bus.md#gleichzeitige-abrufe-und-az).
- **Persönliche Daten** · Die [optionale Anmeldung](../development/operations.md#optionale-anmeldung-im-einzelprozess-sp-020) hält Sitzungen im Prozess. Nur das zusätzliche Profilmodul speichert Einstellungen und Merkliste dauerhaft. Mehrere Replikate sind dafür nicht vorgesehen.
- **Betriebsdaten** · Prometheus liest die [Metriken](../development/monitoring.md) des Prozesses. Der tägliche Referenzlauf schreibt seinen eigenen Status. Eine grüne Bereitschaftsprüfung sagt nichts über die fachliche Aktualität aus.

## Ausbau und Entscheidungen

D2 sieht eine Studio-Anbindung auf Basis des [Konfigurationsvertrags](../../contracts/v1/README.md) vor. Der laufende Server hat keinen Studio-Empfang. Für Änderungen gelten die [Architekturentscheidungen](decisions/README.md), [Schutzgrenzen](../security/README.md) und [Pilotnachweise](../compliance/README.md).
