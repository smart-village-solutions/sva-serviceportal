## ADDED Requirements

### Requirement: Ortswahl
Das Portal SHALL Vorschläge nach Gebietstyp und übergeordnetem Gebiet unterscheiden und nur erlaubte Gebietskennungen übernehmen.

#### Scenario: Gleichnamige Gebiete
- **WHEN** mehrere Orte denselben Namen haben
- **THEN** bleibt das aktuelle Gebiet bis zur ausdrücklichen Auswahl bestehen

#### Scenario: Ort vor Suche
- **WHEN** das Portal einen Ort vor der Suche verlangt und der Ort fehlt
- **THEN** fordert das Portal vor der Freitextrecherche eine Auswahl an

### Requirement: Leistungssuche
Das Portal SHALL die BUS-Reihenfolge erhalten und Suchtexte aus Browser-URLs fernhalten.

#### Scenario: Rückkehr nach Ortswechsel
- **WHEN** eine Person die Detailseite öffnet, einen anderen Ort wählt und zu den Treffern zurückkehrt
- **THEN** wird der Suchbegriff im neuen Gebiet verwendet

#### Scenario: Neue Sitzung
- **WHEN** eine Suchadresse in einer neuen Sitzung geöffnet wird
- **THEN** bleibt das Eingabefeld leer
