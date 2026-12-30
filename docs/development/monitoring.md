# Überwachung im Dateibetrieb

## Anschluss

Der interne Listener stellt `/healthz`, `/readyz` und `/metrics` auf Port 9090 bereit. Der Host bindet den Verwaltungsport nur an Loopback. `/readyz` nennt die laufende Softwareversion, Revision und die aktiven Portalstände. Die Bereitschaftsprüfung prüft Konfiguration und Schlüsselverfügbarkeit. Für die Erreichbarkeit von außen zusätzlich einen HTTPS-Abruf über den Proxy einrichten.

[Prometheus-Konfiguration](../../ops/monitoring/prometheus.yml) und [Regeln](../../ops/monitoring/rules.yml) zusammen einbinden. Der Beispielname `portal:9090` setzt ein gemeinsames internes Netz voraus. Bei Prometheus auf demselben Host als Ziel `127.0.0.1:<ADMIN_PORT>` wählen. Speicherfristen, Alarmempfänger und Benachrichtigungskanal werden je Installation festgelegt. Die Vorlage versendet keine Nachrichten. Für die Abnahme den Empfang einer simulierten Störung über den freigegebenen Kanal nachweisen.

## Alarme zuordnen

Die [Vorlage](../../ops/monitoring/prometheus.yml) fragt alle 15 Sekunden ab und wertet die [Regeln](../../ops/monitoring/rules.yml) ebenso häufig aus. Auf dem Host zeigt `http://127.0.0.1:9091/targets` das Scrape-Ziel und `/alerts` den Alarmzustand.

- `PortalUnavailable` meldet nach zwei Minuten einen fehlenden oder nicht erreichbaren Messpunkt. Bei lokal funktionierendem `/metrics` das Compose-Netz und das Ziel `portal:9090` prüfen.
- `PortalNotReady` meldet nach zwei Minuten `portal_ready == 0`. Mit der [Diagnose am Host](operations.md#störungen-eingrenzen) fortfahren.
- `PortalErrorRate` und `PortalSlow` nach Portal und Komponente trennen. Die Regeln verwenden ein gleitendes Fünf-Minuten-Fenster und verlangen eine anhaltende Überschreitung für fünf bzw. zehn Minuten.
- `PortalReferenceMissing`, `PortalReferenceFailed` und `PortalReferenceChanged` betreffen den [Tageslauf](#tägliche-referenzen-für-havelland). Die Vorlage erwartet ausdrücklich Havelland. Ohne diesen Prüfsatz die Referenzregeln installationsbezogen anpassen, sonst alarmiert bereits die fehlende Zeitreihe.

## Messgrenzen

- `portal_request_duration_seconds` erfasst je Portal die Zeit vom Eintritt in die dynamische Route nach Domainauflösung bis zum Response-Objekt. Darin enthalten sind Wartezeiten auf BUS sowie dynamische Medien und Karten. Netzweg zum Browser, Proxy, Übertragung des Antwortkörpers, statische Runtime-Dateien, `/auth/*`, `/einstieg` und Zählanfragen sind ausgenommen. `portal_request_errors_total` zählt hier 5xx und unbehandelte Ausnahmen.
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

## Lokale Zustellprobe

Nach dem [lokalen Image-Build](operations.md#lokale-containerprobe) im Repository-Stamm mit Node 24, Python ab 3.11 und Docker Compose ausführen. `IMAGE` muss ein lokal vorhandenes Portalimage bezeichnen.

```sh
IMAGE=sva-serviceportal:probe python3 -B ops/mail-probe/check.py
```

Die [Probe](../../ops/mail-probe/check.py) erzeugt ein eigenes Compose-Projekt und einen temporären Paketstand ohne echte Schlüssel. Sie schreibt einen technischen Referenzfehler. Prometheus liest die Portalmetriken und wertet die [Betriebsregeln](../../ops/monitoring/rules.yml) im Zwei-Sekunden-Takt aus. Der lokale Alertmanager sendet an Mailpit. Nach dem ersten Empfang korrigiert die Probe den Status und prüft auch die Entwarnung. Zusätzlich übernimmt ein Python-Testclient den Mailentwurf aus der gerenderten Wohngeldseite und sendet ihn per SMTP an dasselbe lokale Postfach. Der Test liest Empfänger, Betreff und Orts- und Leistungsbezug zurück.

Erwartete Ausgaben sind `firing PortalReferenceFailed`, `Fehler melden · 101688305` und `resolved PortalReferenceFailed`. Die Ports für den Host liegen auf Loopback. Das Testprojekt wird danach abgebaut. Die [Testkonfiguration](../../ops/mail-probe/compose.yaml) gilt ausschließlich für die lokale Probe. In der Zielumgebung müssen Betreiber den tatsächlichen Alarmkanal, das System-Mailprogramm und das freigegebene Postfach separat prüfen.

## SP-011 · Drosselung im BUS erkennen

Ein betriebsbereites Portal kann bei der Recherche eingeschränkt sein. Unter `/metrics` gibt es pro aktiviertem Portal bereits vor der ersten Nutzung einen Nullwert für HTTP 429. Die internen Messwerte enthalten keine Suchtexte, Orts- oder Leistungskennungen, Schlüssel, Header oder Antwortinhalte.

| Metrik | Auswertung |
| --- | --- |
| `portal_bus_attempts_total{portal,status,outcome}` | Jeder abgeschlossene Live-Versuch einmal. Status ist der HTTP-Code oder `none` ohne Antwort. Ergebnisse sind `success`, `not_found`, `http_error`, `invalid_response`, `timeout` und `transport`. Eine erwartete fehlende Leistung erhöht den Fehlerzähler nicht. |
| `portal_bus_in_flight{portal}` | Anzahl gerade laufender Abrufe einschließlich Antwortprüfung. Kurze Spitzen zwischen Messpunkten können fehlen. |
| `portal_bus_retry_after_seconds` | Histogramm der verwertbaren Retry-After-Vorgaben bei 429. Die Vorgabe ist keine gemessene Wartezeit. |

Der Adapter wiederholt einen fehlgeschlagenen Transport nicht automatisch. Ein erneuter Abruf nach Ablauf einer Cache-Frist ist ein neuer Versuch. Cache-Treffer und geteilte Ergebnisse erzeugen keinen zusätzlichen Transport. Mit `portal_bus_cache_total` die Ereignisse miss, shared, refresh, refresh_error und avoided parallel betrachten. Die Summe aller Versuche entspricht dem BUS-Dauerzähler. HTTP 200 mit ungültigem Schema bleibt über `outcome="invalid_response"` erkennbar.

### Regeln und Rückweg

Die Vorlage misst und bewertet alle 15 Sekunden. Die Aufzeichnung vergleicht pro Instanz den Zähler mit dem letzten gültigen Wert im 45-Sekunden-Fenster vor dem aktuellen Intervall. Bei erkanntem Reset zählt der neue Stand. Nach einer kurzen Lücke erscheint ein Zuwachs erst bei Wiederaufnahme. Der erste Wert und der Wert nach längerer Lücke bilden jeweils eine neue Basis. Eine Spitze direkt nach einem unbeobachteten Neustart kann verloren gehen.

- PortalBus429Warning ab zehn beobachteten 429 in einer Minute oder über fünf Prozent bei mindestens 50 Versuchen in fünf Minuten.
- PortalBus429Critical ab 100 in einer Minute. Diese Stufe unterdrückt die 429-Warnung. Der allgemeine Fehleralarm bleibt unabhängig.
- PortalBusAttemptsMissing nach zwei Minuten bei erreichbarem Ziel und vorhandener BUS-Dauerreihe ohne 429-Basiswert. Bei Totalausfall greift PortalUnavailable.

Erst mit synthetischen Daten die [Containerprobe](operations.md) und im gepinnten Prometheus-Image aus dem Verzeichnis ops/monitoring die Befehle `promtool check config prometheus.yml` und `promtool test rules rules.test.yml` ausführen. E2E-08 um Folgeabrufe und Cacheverhalten ergänzend auswerten. Kein Lasttest gegen den echten BUS.

Vor Umschaltung aktive Revision, Datenstand, Proxyziel und Regeldateien sichern. Kandidat mit separatem Alias und isoliertem Kontrollport prüfen. Erst nach gültiger Nullreihe, Bereitschaft und erfolgreichem Smoke-Test den Proxy und das einzelne Scrape-Ziel koordiniert wechseln. Referenzjob und Statusdatei prüfen. Bei Fehler Proxy und Ziel auf den bisherigen Dienst zurückstellen, gesicherte Regeln und Intervalle wieder laden und Bereitschaft, Metriken und Testabruf kontrollieren. Keine externe Zustellung aktivieren.
