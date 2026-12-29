# Definition of Done

Prüfe die Kriterien für den tatsächlichen Änderungsumfang. Begründe Ausnahmen. Eine nicht ausgeführte erforderliche Prüfung bleibt offen.

## Für jede Änderung

- [ ] Aufgabe, erwartetes Verhalten und Abgrenzung sind dokumentiert. Die [Gegenprüfung](release.md) enthält den geprüften Stand und das Ergebnis. Die Entscheidung der Projektleitung ist dokumentiert.
- [ ] Die Änderung ist nachvollziehbar und enthält keine Geheimnisse oder privaten Originaldaten.
- [ ] Betroffene Dokumentation, Verträge und Tests sind aktuell. Neue Links und Beispiele wurden geprüft.
- [ ] Anwendbare Format-, Typ-, Lint-, Test- und Buildprüfungen sind erfolgreich. Fehlende Automatisierung ist sichtbar vermerkt.

## Je nach Änderung

- [ ] Fachlogik besteht positive und negative Referenzfälle, einschließlich unvollständiger Daten und Ortswechsel.
- [ ] Oberfläche funktioniert mobil, am Desktop, per Tastatur, mit Zoom und mit assistiven Technologien. Automatisierte Befunde wurden manuell bewertet.
- [ ] Schnittstellen behandeln ungültige Antworten, Zeitlimits und Versionswechsel. Portaltrennung und Fehlerfälle sind getestet.
- [ ] Betriebsänderungen beschreiben Konfiguration, Beobachtbarkeit, Auswirkungen und Rückweg. Sicherheits- und Lizenzfragen sind geklärt.

## Konfiguration und Nachnutzung

- [ ] Für D1 funktionieren Erststart, Änderung, Ablehnung, Wiederanlauf und Rücknahme mit lokalen JSON-Dateien und Medien ohne Studio. Ein fehlender gültiger Erststand gibt keine Beispieldaten aus.
- [ ] Ein unverändertes Image zeigt mit der Musterstadt-Konfiguration ausschließlich deren Inhalte. Portaltrennung und Fehlerfälle sind belegt.
- [ ] Für D2 zusätzlich gleiche Darstellung, Rechte, Vorschau, Veröffentlichung, Aktivierungsbestätigung und Rücknahme über das Studio prüfen.

## Release und Inbetriebnahme

Für eine Testfreigabe den konkreten Build, die Konfigurationsversion, die [Kernwege](../testing/e2e-scenarios.md), bekannte Einschränkungen und die Wiederherstellung dokumentieren. Eine falsche örtliche Weiterleitung oder ein Zugriff auf ein fremdes Portal blockiert die Freigabe.

Für den Produktivbetrieb zusätzlich fachliche Abnahme, aktuelle Datenrechte, Barrierefreiheitsprüfung, Datenschutz, Sicherheitsbewertung, Betriebsverantwortung und Freigabe anhand der [Nachweisliste](../compliance/README.md) belegen.

## Nachweis im Pull Request

| Aufgabe und Stand | Geprüftes Verhalten | Methode und Ergebnis | Offene Punkte und Zuständigkeit |
| --- | --- | --- | --- |
| Referenz und Commit | Abnahmekriterium | Testlauf oder manuelle Prüfung | Risiko und nächste Prüfung |

## Öffentliche Seiten und Auffindbarkeit

- [ ] Ohne JavaScript sind Hauptinhalt, eindeutige H1, geordnete Überschriften, Suchbereiche, Listen, erreichbare Links und die zugehörigen Stellen im HTML vorhanden.
- [ ] Titel, Beschreibung, bevorzugte URL, Sprache und Open Graph passen zu Portal und Ort. Nur tatsächlich verfügbare Sprachfassungen werden als Alternativen ausgegeben.
- [ ] JSON-LD lässt sich parsen und stimmt mit der Auskunft überein. Freitext, unklare Zuständigkeiten und fehlende Koordinaten führen zu keinen erfundenen Daten.
- [ ] Ortswechsel, Direktaufruf und Rücknavigation sind getestet. Verschiedene örtliche Zuständigkeiten behalten eigene Adressen. Keine Suchtexte oder temporären Referenzen in Metadaten oder Sitemap.
- [ ] Vorschau, interne Suche und Fehler bleiben von der Indexierung ausgeschlossen. HTTP-Status, robots.txt, Sitemap und optionaler LLM-Wegweiser wurden je Domain geprüft.
- [ ] Vor Veröffentlichung die freigegebene Hauptdomain, Crawlerregeln und öffentliche Erreichbarkeit mit dem konkreten Build nachweisen.
