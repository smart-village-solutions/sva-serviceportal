## ADDED Requirements

### Requirement: Werkzeuge im Seitenkopf
Das Portal SHALL Navigation, Sprachwahl und Farbmodus auf Desktop und Mobilgeräten zugänglich machen.

#### Scenario: Farbmodus
- **WHEN** eine Person die Darstellung wechselt
- **THEN** ändern sich die Farben des gesamten Portals ohne Verlust des aktuellen Ortes

#### Scenario: Sprachwahl
- **WHEN** die Sprache auf der Leistungsseite gewechselt wird
- **THEN** bleiben Ort, Leistung und Farbmodus erhalten

#### Scenario: Konto
- **WHEN** die Seite ohne Anmeldefunktion angezeigt wird
- **THEN** entfällt das Kontosymbol

### Requirement: Individuelle Darstellung
Das Portal SHALL Schriftgröße, Kontrast, Farbmodus, Linkunterstreichung und reduzierte Bewegung ohne Konto anbieten.

#### Scenario: Schmale Ansicht
- **WHEN** die separate Farbtaste entfällt
- **THEN** bleibt der Farbmodus im Dialog mit der Tastatur erreichbar

#### Scenario: Zurücksetzen
- **WHEN** die Standardeinstellungen wiederhergestellt werden
- **THEN** gelten wieder die Systemvorgaben und die ausgewählte Leistung bleibt erhalten
