## ADDED Requirements

### Requirement: Standort der zuständigen Stelle
Das Portal SHALL eine zuordenbare einzelne Besuchsanschrift im Bereich der zuständigen Stelle kartografisch darstellen.

#### Scenario: Eindeutige Hausnummer
- **WHEN** Straße, Hausnummer, Postleitzahl und Ort genau einen Standort ergeben
- **THEN** zeigt die Karte dort einen Pin

#### Scenario: Nur Straße bekannt
- **WHEN** nur die Straße im angegebenen Postbezirk und Ort eindeutig zugeordnet werden kann
- **THEN** erscheint eine gekennzeichnete ungefähre Ansicht ohne Pin

#### Scenario: Fehlende Zuordnung
- **WHEN** die Zuordnung scheitert oder der Kartendienst ausfällt
- **THEN** bleiben Anschrift und Kontakte ohne Karteninteraktion zugänglich

### Requirement: Konfigurierbarer Standort je Organisationseinheit
Das Portal SHALL optionale Koordinaten je Portal und BUS-Organisationseinheit über den gemeinsamen Datei- und Studio-Vertrag akzeptieren.

#### Scenario: Gespeicherter Besuchereingang
- **WHEN** eine Stelle konfigurierte Koordinaten besitzt
- **THEN** verwendet die Karte diese ohne Geokodierung und eine einzelne Besuchsanschrift verlinkt auf diesen Punkt
- **AND** der Anschriftentext bleibt unverändert

#### Scenario: Getrennte Portale
- **WHEN** dasselbe Amt in einem anderen Portal keinen Eintrag besitzt
- **THEN** gilt dort weiterhin die automatische Zuordnung
