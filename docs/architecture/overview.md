# Aufbau des Rechercheportals

**Zielbild für die erste Version.** Die lokale Vorschau verbindet die Webanwendung und den [BUS-Adapter](bus.md). Die folgenden Abschnitte beschreiben auch den geplanten Ausbau. Die [Produktgrenze](decisions/0001-rechercheportal.md) bestimmt den Aufbau.

## Der Weg einer Anfrage

1. Der Portalserver ermittelt anhand einer bekannten Domain das Portal. Unbekannte Domains führen zu einer neutralen Fehlerseite. Die Portal-ID legt die veröffentlichte Konfiguration und den erlaubten Gebietsraum fest.
2. Die Suche liefert auch ohne ausgewählten Ort Orientierung. Für eine verbindliche örtliche Zuordnung benötigt die Anwendung das für die Leistung maßgebliche Gebiet. Bei Wohngeld zählt die Wohnung. Das Standardgebiet des Kreises ersetzt diese Auswahl nicht.
3. Ein serverseitiger Adapter liest Leistungen, Gebiete, Zuständigkeiten und Formulare aus der SVA-BUS-API. Er validiert die Antworten und trennt zentrale Texte von örtlichen Ergänzungen. Die Fachlogik erhält Quellen, IDs, Geltungsbereich und fehlende Werte.
4. Die Oberfläche zeigt den gültigen Ort, mögliche nächste Schritte und die zuständige Stelle. Bei Unsicherheit bietet sie eine Rückfrage oder einen geprüften Hilfeweg an. Der Wechsel zum externen Angebot ist erkennbar.

## Module und Verträge

| Grenze | Verantwortung | Nachweis |
| --- | --- | --- |
| Weboberfläche | Navigation, Suche, Detailseiten, zugängliche Zustände und teilbare Links | Browser- und Tastaturtests |
| Fachlogik | Gebiete, örtliche Ergänzungen, Zuständigkeit, Zusammenführung und Auswahl externer Angebote | Datierte Referenzfälle mit erwarteten Ergebnissen |
| BUS-Adapter | Authentifizierung, Antwortprüfung, Zeitlimits und Fehlerübersetzung | Vertragstests ohne echte Schlüssel |
| Konfiguration | Domainzuordnung, Branding, Navigation, Hilfe, Version und Aktivierung | Gültige, ungültige und ältere Beispieldokumente |
| Betrieb | Startbereitschaft, Protokolle, Metriken und Rückkehr zur vorherigen Version | Wiederanlauf- und Rücksetztest |

Im [Dateibetrieb](../development/file-operation.md) aktiviert der Betreiber lokale Pakete. Ein späterer Studio-Zugang verwendet denselben [Konfigurationsvertrag](../../contracts/v1/README.md). OpenAPI beschreibt Übertragung und Aktivierungsbestätigung, JSON Schema die Nutzdaten. Der Server prüft Portalbindung, Version und Inhalt vor dem atomaren Wechsel. Bei Fehlern bleibt die letzte gültige Fassung aktiv. Fehlt sie, bleibt das Portal gesperrt. Entwürfe erreichen den öffentlichen Pfad nie.

## Auslieferung

Ein modularer Monolith wird zunächst als eigenständige Installation für das Havelland auf Hetzner geplant. Vorgesehen sind ein portables OCI-Image und Compose. Eine spätere gemeinsame Installation nutzt dieselben Module. Konfiguration, Schlüssel und Cache werden bereits beim Entwurf pro Portal getrennt. Für Diagnosen sind bereinigte Signale über OpenTelemetry vorgesehen.

Die [Werkzeugauswahl](decisions/0002-werkzeuge.md) ist festgelegt. Siehe auch [Sicherheit](../security/README.md) und [Nachweise](../compliance/README.md).

Der [Testbetrieb](decisions/0006-testbetrieb.md) trennt öffentlichen Zugriff und interne Überwachung.
