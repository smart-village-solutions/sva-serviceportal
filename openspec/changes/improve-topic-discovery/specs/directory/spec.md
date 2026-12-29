## ADDED Requirements

### Requirement: Orientierung im Themenbaum
Das Portal SHALL für beide Zielgruppen lokale Themen mit Symbol, Beispielen und Zahl verschiedener Leistungen anbieten.

#### Scenario: Mehrere Zuordnungen
- **WHEN** eine Leistung in zwei Unterthemen vorkommt
- **THEN** zählt sie im gemeinsamen Oberthema einmal und gebietsfremde Leistungen entfallen

#### Scenario: Startseite
- **WHEN** eine Person die Zielgruppe wechselt
- **THEN** sind örtliche Themen direkt erreichbar und die vollständige Übersicht bleibt zugänglich

#### Scenario: Leistungswahl
- **WHEN** die örtliche Auskunft vorliegt
- **THEN** ergänzen vorhandene Kurztexte und zuständige Stellen die Kacheln und nur eindeutige Anträge erhalten Direktlinks

#### Scenario: Ausfall
- **WHEN** eine Ergänzung ausfällt
- **THEN** bleiben vorhandene Navigation, Suche und Detailverweise nutzbar
