# Aufgabenübersicht

Jede Kennung bleibt stabil. Statusfolge „Offen“, „Bereit“, „In Arbeit“, „Review“, „Erledigt“. Bei Blockaden die Ursache und den nächsten Prüftermin ergänzen. Für neue Aufgaben gibt es eine [Issue-Vorlage](../../.github/ISSUE_TEMPLATE/task.yml).

| ID | Ergebnis | Status | Nachweis oder Abnahmekriterium |
| --- | --- | --- | --- |
| SP-001 | Stack und Arbeitsregeln | Review | ADR 0002, Beitragsrichtlinie und lokale Startanleitung |
| SP-002 | Portal-Workspace und CI | Review | Frische Installation, Build, Browser- und Unit-Tests ohne Schlüssel. [OSS-Metadaten und CI](repository.md) |
| SP-003 | Lesender BUS-Adapter | Review | [BUS-Zugriffe](../architecture/bus.md) und getrennte Fehlertypen, keine Schlüssel im Client |
| SP-004 | Konfigurationsvertrag | Review | Versionierte OpenAPI- und Schema-Beispiele inklusive ungültiger Konfiguration |
| SP-005 | Portal und Domain trennen | Review | [Domainbindung](../architecture/decisions/0004-domainbindung.md) mit einem und zwei Portalen, unbekannter Domain und parallelen Zugriffen geprüft |
| SP-006 | Gebiets- und Katalogsuche | Review | [Kurztexte aus der Suchantwort](../../openspec/changes/show-search-result-teasers/proposal.md) ohne weitere Abfrage. Katalog nach ID zusammengeführt und mit Orts- und Buchstabenrückweg getestet. Gebietsabgleich per CLI verfügbar. Laufzeit auf dem Zielsystem offen. |
| SP-007 | Vollständige Leistungsdetails | Review | [Navigation und Druck](../../openspec/changes/improve-service-detail-navigation/proposal.md) lokal geprüft. Örtliche Angaben, mehrere Stellen, Formulare und [geprüfte Übergabe](../testing/e2e-scenarios.md#übergabe-an-einen-externen-dienst) getestet. BUS-Ziele ohne Einzelfreigabe. Reale Verwaltungsadresse offen. |
| SP-008 | Ausfallsicherheit | Review | Teilabfragen, Wartezeiten, Aktualität und Ausfall lokal geprüft. |
| SP-009 | Weitere Zugänge | Review | Themenbaum mit Ortsfilter, Behördenverzeichnis und Standortprofile lokal geprüft. Ortskarte aus BKG VG5000 (01.01.2026) mit 26 Gemeinden, Liste mit zusätzlich 112 Ortsteilen und drei Ämtern. Gebietsänderungen vor Übernahme prüfen. |
| SP-010 | Studio-Integration (D2) | Offen | Optional nach eigenständigem Produktivstart. Auf Basis von SP-004 und SP-014 bis SP-018 Vorschau, Veröffentlichung, Rollback und Rollen nachweisen |
| SP-011 | Pilotabnahme und Betrieb | In Arbeit | [Testbetrieb](operations.md) eingerichtet. [Technische TSA-Probe](../testing/tsa.md) vorbereitet. [Browserwege und Referenzfälle](../testing/e2e-scenarios.md#browserwege-und-referenzfälle) automatisiert. [Nachweise](../compliance/README.md) und fachliche Abnahme für den konkreten Stand |
| SP-012 | Auffindbarkeit und Semantik | Review | [OpenSpec](../../openspec/changes/add-portal-discovery/proposal.md), serverseitiges HTML, strukturierte Daten, Crawler- und URL-Prüfung |
| SP-013 | Hilfe und Kontakt | Review | [OpenSpec](../../openspec/changes/add-portal-help/proposal.md), zweisprachige FAQ, Direktlinks und Portaltrennung |
| SP-014 | Dateikonfiguration spezifizieren | Review | Vorhandenes JSON-Format, Erweiterungen, Medien und Migration gegen das gemeinsame versionierte Schema prüfen. |
| SP-015 | Portalspezifische Vorgaben auslagern | Review | Gestaltung, Inhalte, Navigation, Sprachen, Hilfe, Ortswahl, Themen, SEO und optionale Funktionen ohne Änderungen am Code verwalten. |
| SP-016 | Gebietsdaten und Karten entkoppeln | Review | Hierarchie, Kartenressourcen und Standortkorrekturen je Portal austauschen und aktualisieren. |
| SP-017 | Laufende Konfiguration sicher wechseln | Review | Vollständig prüfen, ohne Neustart aktivieren, Fehler anzeigen, gültigen Stand erhalten und Rücknahme testen. |
| SP-018 | Nachnutzung im Dateibetrieb belegen | Review | Mit gleichem Image Musterstadt betreiben. Wechsel, Domaintrennung, Cache, lokale Notfallsperre und Fehlerbericht prüfen. |
| SP-019 | BUS-Abrufe über Seitenaufrufe hinweg reduzieren | Review | [Cache](../architecture/bus.md#gleichzeitige-abrufe-und-az), E2E-08, getrennte Versionen, begrenzte Aktualität und Metriken |
| SP-020 | [Optionale Anmeldung und persönlicher Bereich](../../openspec/changes/prepare-portal-login/proposal.md) | In Arbeit | Nach der ersten Version. E2E-01 und E2E-02 ohne Konto erhalten, Kontowechsel und Ausfall prüfen. |
| SP-021 | [Startseite und Datenübertragung](../../openspec/changes/optimize-portal-delivery/proposal.md) | Review | Referenzbild unter 300 KB, Komprimierung und Paketwechsel im Browser prüfen. |

SP-001 bis SP-003 gehören zum [ersten OpenSpec-Change](../../openspec/changes/bootstrap-serviceportal/proposal.md). GitHub-Issues und PRs erst nach Freigabe der jeweiligen Veröffentlichung zuordnen. Sicherheitsmeldungen separat behandeln.

## Reihenfolge der Auslieferung

Der [Dateibetrieb](file-operation.md) ist lokal umgesetzt. Wechsel und Rücknahme sind mit demselben Build geprüft. Die [Containerprobe](operations.md) deckt zwei Portale und die Rücksicherung ab. Der integrierte Lauf mit unabhängigen Zugängen und Testpostfach steht aus. SP-014 bereitet SP-015 und SP-016 vor. Danach folgen SP-017 und SP-018. Die Betriebsabnahme in SP-011 setzt die Nachweise für D1 voraus. SP-010 ist ein späterer optionaler Ausbau (D2). Beide Betriebsarten verwenden dieselbe geprüfte Konfiguration. Die [Testfälle](../testing/e2e-scenarios.md) unterscheiden die Nachweise je Betriebsart.

## Grundlagenphase

[Meilenstein Produkt- und Architekturgrundlage](https://github.com/smart-village-solutions/sva-serviceportal/milestone/1)

| Prüfauftrag | Bezug | Abschluss |
| --- | --- | --- |
| [#1 Produktumfang](https://github.com/smart-village-solutions/sva-serviceportal/issues/1) | SP-001, SP-006 bis SP-010 | Ziele und Abgrenzung überprüft |
| [#2 Architektur](https://github.com/smart-village-solutions/sva-serviceportal/issues/2) | SP-002 bis SP-005 | Verantwortlichkeiten und Verträge geklärt |
| [#3 Qualitätsregeln](https://github.com/smart-village-solutions/sva-serviceportal/issues/3) | SP-001, SP-002, SP-011 | [Freigabeverfahren](release.md) geprüft |
| [#4 Testabdeckung](https://github.com/smart-village-solutions/sva-serviceportal/issues/4) | SP-002 bis SP-011 | Abdeckung und Lücken je Anforderung dokumentiert |
| [#5 Entscheidung](https://github.com/smart-village-solutions/sva-serviceportal/issues/5) | Nach #1 bis #4 | Prüfstand, Entscheidung und nächste Etappe festgehalten |

Der Status im Meilenstein steuert die nächste Funktionsetappe. „Bereit“ in der Aufgabenliste beschreibt die fachlichen Voraussetzungen einer Aufgabe. Die Freigabe der nächsten Etappe ist davon getrennt.
