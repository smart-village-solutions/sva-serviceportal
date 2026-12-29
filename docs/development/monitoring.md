# Überwachung im Dateibetrieb

## Anschluss

Der interne Listener stellt `/healthz`, `/readyz` und `/metrics` auf Port 9090 bereit. Der Host bindet den Verwaltungsport nur an Loopback. `/readyz` nennt die laufende Softwareversion, Revision und die aktiven Portalstände. Die Bereitschaftsprüfung prüft Konfiguration und Schlüsselverfügbarkeit. Für die Erreichbarkeit von außen zusätzlich einen HTTPS-Abruf über den Proxy einrichten.

[Prometheus-Konfiguration](../../ops/monitoring/prometheus.yml) und [Regeln](../../ops/monitoring/rules.yml) zusammen einbinden. Der Beispielname `portal:9090` setzt ein gemeinsames internes Netz voraus. Bei Prometheus auf demselben Host als Ziel `127.0.0.1:<ADMIN_PORT>` wählen. Speicherfristen, Alarmempfänger und Benachrichtigungskanal werden je Installation festgelegt. Die Vorlage versendet keine Nachrichten. Für die Abnahme den Empfang einer simulierten Störung über den freigegebenen Kanal nachweisen.

## Messgrenzen

- `portal_request_duration_seconds` erfasst je Portal die Zeit vom Eintritt in die dynamische Route nach Domainauflösung bis zum Response-Objekt. Darin enthalten sind Wartezeiten auf BUS sowie dynamische Medien und Karten. Netzweg zum Browser, Proxy, Übertragung des Antwortkörpers, statische Runtime-Dateien und Zählanfragen sind ausgenommen. `portal_request_errors_total` zählt hier 5xx und unbehandelte Ausnahmen.
- `component="bus"` misst jeden Live-Abruf separat vom Transportbeginn bis einschließlich JSON- und Schemaprüfung. Transport-, Berechtigungs-, Format- und sonstige HTTP-Fehler zählen auch bei einer verwendbaren Teilansicht. Eine regulär fehlende Leistung zählt nicht als Störung. Parallele Abrufe können sich überlappen. Ein Abzug der BUS-Summe von der Portalzeit liefert daher keine reine Rechenzeit. Bei Fixture-Daten bleibt der BUS-Zähler bewusst null. Der tägliche Abgleich läuft in einem eigenen Prozess.
- Die Startwerte der Regeln sind zwei Minuten Ausfall, mehr als fünf Prozent Fehler über fünf Minuten und p95 über 2,5 Sekunden während zehn Minuten. Bei kleinen Fallzahlen die absoluten Mengen ergänzend prüfen. Für Lastproben zusätzlich die Ende-zu-Ende-Laufzeit am Client messen.

## Anonyme Zähler

`portal_usage_total` zählt im Browser ausgelöste Ereignisse pro Portal. Die Auswertung über `sum by (portal, action) (increase(portal_usage_total[1d]))` berücksichtigt beobachtete Prozessneustarts. Der Prozess hält nur Summen im Speicher. Ohne laufende Erfassung gehen sie beim Neustart verloren. Ereignisse vor der ersten Abfrage oder zwischen dem letzten Abruf und einem Ausfall können fehlen.

| Aktion | Bedeutung |
| --- | --- |
| portal_open | Erstes Laden der Anwendung im Dokument, auch über einen Direktlink |
| service_view | Geladene Leistungsansicht |
| search, search_empty | Erste Ergebnisseite einer Suche und Teilmenge ohne Treffer |
| location_change, language_change | Wechsel von Ort beziehungsweise Sprache innerhalb der Anwendung |
| online_click, form_click | Klick auf einen Onlinedienst beziehungsweise ein Formular |
| feedback_open | Aufruf des E-Mail-Links für eine Fehlermeldung |

Die Werte belegen weder individuelle Besucher noch Antragsabschlüsse oder den Versand einer E-Mail. Das Portal kann die Zustellung einer Nachricht über das lokale Mailprogramm nicht feststellen. JavaScript, Browserunterstützung, Do Not Track und abgebrochene Anfragen beeinflussen die Zählung. Der Browser schickt an `POST /_usage` einen festen Aktionsnamen ohne Nutzlast, Cookies und Referrer. Das Portal speichert keine Suchbegriffe, Ziele, Nutzerkennungen oder Inhalte der Meldungen. Matomo bleibt davon unabhängig. Die Zähler eignen sich nicht zur Abrechnung. Proxy-Zugriffsprotokolle bleiben deaktiviert.

## Tägliche Referenzen für Havelland

Das Containerverzeichnis `/monitor` muss für UID 1000 schreibbar sein. Der Lauf liest ausschließlich den Havelland-Schlüssel aus dem eingehängten Schlüsselverzeichnis und nutzt die SVA-API. Das Konfigurationsverzeichnis bleibt schreibgeschützt. Die Statusdatei `reference-status.json` enthält nur den Abschlusszeitpunkt in Unix-Sekunden und die Anzahlen der geprüften, geänderten und technisch ungeklärten Fälle. Die Journalausgabe beschränkt sich auf Zeitpunkt, Referenzstand, öffentliche Fallkennungen und Fehlerkategorien.

[Service](../../ops/monitoring/portal-reference.service) und [Timer](../../ops/monitoring/portal-reference.timer) sind Vorlagen für den Docker-Host mit Compose-Projekt `sva-serviceportal-test` und einer Portalinstanz. Vor der Aktivierung Projektnamen und Docker-Pfad prüfen. Nach Freigabe beide Dateien nach `/etc/systemd/system/` installieren, `systemctl daemon-reload` und `systemctl enable --now portal-reference.timer` ausführen. Für einen ersten Lauf `systemctl start portal-reference.service` verwenden. Der Timer startet täglich ab 04:15 UTC und holt verpasste Läufe nach. Nur auf Installationen mit freigegebenem Havelland-Zugang einschalten.

- Fehlender, ungültiger oder über 26 Stunden alter Status löst nach fünf Minuten einen eigenen Alarm aus. Timer, Mount und Rechte prüfen.
- Technische Fehler separat beheben und den Abgleich wiederholen. Ein ungeprüfter Fall belegt keine fachliche Änderung.
- Änderungen anhand der Fälle im Journal prüfen. Referenzdaten erst nach fachlicher Klärung aktualisieren. Beide Befunde können gleichzeitig vorliegen. Der Prozess liefert 0 bei Übereinstimmung, 1 bei Änderung, 2 bei technischer Störung und 3 bei beiden Befunden. Alle Abweichungen sind im Dienststatus sichtbar.

## Lokal prüfen

Im Verzeichnis `ops/monitoring` prüfen `promtool check config prometheus.yml` und `promtool test rules rules.test.yml` die Konfiguration und simulierte Störungen ohne Nachrichtenversand. Die Tests ersetzen keine Prüfung des externen Zugangs und der Alarmzustellung in der Zielumgebung.

## BUS-Cache

`portal_bus_cache_total` zählt pro Portal frische Treffer (hit), Erstabrufe (miss), geteilte Anfragen (shared), Aktualisierungen (refresh), deren Fehler (refresh_error), Rückgaben älterer Daten (stale), verdrängte (eviction) und zu große Einträge (oversize). Der Zähler avoided erfasst vermiedene BUS-Aufrufe einschließlich der Bündelung. Die Ereignisse können sich überschneiden. Der erste Zugriff, der eine Hintergrundaktualisierung startet, spart keinen Aufruf. Suchtexte, Ortsangaben und IDs einzelner Leistungen sind keine Labels.

```promql
sum by (portal) (increase(portal_bus_cache_total{event="avoided"}[1h]))
```
