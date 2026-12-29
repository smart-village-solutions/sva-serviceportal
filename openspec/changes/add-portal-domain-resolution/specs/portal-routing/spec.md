## ADDED Requirements

### Requirement: Domain auflösen
Der Portalserver SHALL jede dynamische Anfrage genau einer registrierten Domain zuordnen.

#### Scenario: Nur eine Domain
- **WHEN** eine fremde Domain die einzige Installation anspricht
- **THEN** erhält sie eine neutrale Ablehnung ohne Portalinhalt

#### Scenario: Gemeinsame Installation
- **WHEN** zwei verschiedene Domains parallel Anfragen senden
- **THEN** erhält jede nur ihre öffentliche Konfiguration, ihren Gebietskontext und ihre BUS-Antworten

#### Scenario: Keine gültige Erstkonfiguration
- **WHEN** Dateien ungültig sind oder sich Domainbindungen überschneiden
- **THEN** antwortet der Server mit einem neutralen Wartungshinweis

### Requirement: Gebietsgrenze
Die Recherche SHALL eine fehlende von einer unzulässigen Gebietsangabe unterscheiden.

#### Scenario: Fremdes Gebiet
- **WHEN** eine Gebiets-ID außerhalb der konfigurierten Auswahl liegt
- **THEN** fordert das Portal eine neue Ortswahl an und liefert keine fremde Auskunft
