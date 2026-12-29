# Technische Probe für ID REST ZUFI (lesend)

Grundlage sind das [Verfahren der TSA](https://api.infodienste.de/zertifizierung/) und die [Checkliste 3.9](https://api.infodienste.de/fileadmin/Bibliothek/tsa.de/Schnittstellen_Dokumente/TSA-Infodienste_Zertifizierung_lesend_rest_zufi.pdf), Abschnitte 5.1 und 5.2. Vor dem Termin Fassung und Geltungsbereich bestätigen. Ein erfolgreicher lokaler Lauf belegt das Verhalten der getesteten Version. Die Anerkennung liegt bei TSA.

## Lokale Probe ohne Schlüssel

Im Repository mit Node 24, pnpm und installiertem Playwright Chromium zuerst `pnpm tsa:probe` ausführen. Die Probe prüft Module, Build, Browserpaket und ausgewählte Browserwege. Für die vollständige Regression `pnpm check` nutzen. Für die moderierte Vorführung anschließend `pnpm tsa:demo` starten. Die lokalen Tests und die Demo belegen denselben Port. Vor weiteren Tests die Demo mit Strg+C beenden.

| Aufruf in der isolierten Testvorschau | Erwartung |
| --- | --- |
| [Erster Ort](http://127.0.0.1:4194/?area=10577&service=99009) | Kostenhinweis und 5 EUR bis 25 EUR, Datumsbereich, Dauer, genau der freigegebene Testkontakt, zentrale und lokale Formulare |
| [Zweiter Ort](http://127.0.0.1:4194/?area=10688&service=99009) | 40 EUR, kein Betrag des ersten Ortes. Im erzeugten Link wechselt das Gebiet. Kodierung und Fragment bleiben erhalten. |
| [Ausfall der Linkerzeugung](http://127.0.0.1:4194/?area=10577&service=99010) | Kein Ersatzlink mit fehlenden Parametern. Hinweis, Kontakt und Formulare bleiben sichtbar. Im Serverprotokoll erscheint HTTP 503. |

Die Prüfdaten liegen in `tests/certification-data.ts`. Die Tests prüfen auch den ausgelieferten HTML-Quelltext auf verborgene Daten. Keine echte Antragstellung, keine externen Zielaufrufe und keine Lasttests auf Fremdsystemen durchführen.

## Nachvollziehbarkeit und Aktualität

Bei BUS-Fehlern enthält `bus.request.failed` UTC-Zeit, Portal, Anfragekennung, Dauer, GET-Operation ohne konkrete Datensatz-IDs, Sprache, Land, Fehlerart, HTTP-Status oder null bei fehlender Antwort und ggf. Wartezeit. Im Compose-Betrieb rotiert der lokale Docker-Treiber die Ausgabe mit drei Dateien zu je 5 MB. Bei der Demo den Fehler gezielt einmal auslösen und nur das zugehörige Ereignis dokumentieren. Keine Schlüssel, Header, Suchbegriffe, Rohantworten oder Personenangaben exportieren. Mit TSA klären, ob diese Form zusammen mit einem synthetischen Anfrage-Antwort-Paar genügt und welche Nachweise der vorgeschaltete Dienst liefern muss.

Für den separat autorisierten Datenabgleich über den SVA-Dienst `pnpm check:references` und `pnpm areas:sync` ohne Schreiboption nutzen. Der erste Befehl vergleicht vier Referenzen, der zweite den lokalen Gebietsdatenstand. Im Havelland-Container vergleicht der Referenzlauf mit PORTAL_MONITOR_DIR und PORTAL_STATE_DIR zusätzlich den aktiven Gebietsstand. Der mitgelieferte systemd-Timer ist für täglich 04:15 UTC mit bis zu fünf Minuten Versatz vorgesehen. Installation und letzten erfolgreichen Lauf nachweisen. In reference-status.json müssen total 5, changed 0 und failed 0 stehen. Der Referenzlauf liefert 1 bei Änderungen, 2 bei technischen Fehlern, 3 bei beidem. Abweichungen prüfen und erforderliche Paketänderungen separat freigeben. Der Vergleich aktualisiert keine veröffentlichten Datensätze.

## Schulumgebung und Protokoll

1. Vorab Produktumfang, Zuständigkeit für den SVA-Dienst, Testfälle und erlaubte Nachweisform mit TSA festlegen. Unabhängige Schulinstanz des Vermittlers mit eigenen Zugangsdaten, getrennten Caches und gesperrtem Live-Rückfall bereitstellen lassen. Keine Landeszugänge im Portal hinterlegen.
2. Getrenntes Portalpaket und Testschlüssel verwenden. Vor Beginn anhand eines exklusiven Schuldatensatzes und der Zielbestätigung des Vermittlers den Datenweg belegen. Bei unklarer Zuordnung abbrechen. Keine produktiven Referenzwerte gegen die Schule prüfen.
3. Je Fall Gebiet, Sprache, Leistung, Sollwert im Referenzportal, Istwert, Zeit, Ergebnis und offene Abweichung dokumentieren. Ortswechsel, auswärtige Stellen, mehrere regionale Ebenen, Formulare, Mitarbeiterrechte und dynamische Parameter einzeln vorführen. Nur anonymisierte Belege intern speichern.
4. Version, Image-ID, Paketstand, Vermittlerversion, Prüferrolle, Abweichungen, Nachprüfung und Entscheidung im [Abnahmeprotokoll](pilot.md) festhalten. Fachliche Abnahme, Zertifizierung und Freigabe für den Betrieb getrennt entscheiden.
