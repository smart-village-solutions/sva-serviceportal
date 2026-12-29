## ADDED Requirements

### Requirement: Gebietsbezug
Die Detailseite SHALL allgemeine Inhalte von konkreter Zuständigkeit und örtlichen Aktionen unterscheiden.

#### Scenario: Kreis
- **WHEN** eine Leistung ohne konkrete Ortswahl geöffnet wird
- **THEN** erscheinen Beschreibung und Ortswahl ohne lokale Kontakte und Anträge

#### Scenario: Ortswechsel
- **WHEN** eine ältere Antwort erst nach dem zweiten Ortswechsel eintrifft
- **THEN** stimmen Adresse, Texte, Kontakte und Aktionen auch nach Neuladen mit der letzten Wahl überein

#### Scenario: Fehler einer Teilabfrage
- **WHEN** nur die Stellenabfrage fehlschlägt
- **THEN** bleiben die Beschreibung und ein Hinweis auf den Fehler sichtbar

### Requirement: Sichere Darstellung
Das Portal SHALL Quelleninhalte ohne ausführbares HTML und Antragsziele aus dem BUS ausgeben.

#### Scenario: Doppelte Angebote
- **WHEN** derselbe örtliche Antrag zweimal mit identischem Namen, Ziel und leeren Parametern vorliegt
- **THEN** erscheint er einmal, von anderen Anträgen getrennt

### Requirement: Kompakte Darstellung
Die Detailseite SHALL die Gliederung von Listen erhalten und Urheber sowie Freigaben vollständig am Seitenende bündeln.

#### Scenario: Herkunft
- **WHEN** der BUS Urheber oder Freigaben liefert
- **THEN** stehen Originalbezeichnungen, Werte und Links im Quellenbereich außerhalb des Inhaltsverzeichnisses

#### Scenario: Liste mit Unterpunkten
- **WHEN** ein Listenpunkt eine weitere Liste enthält
- **THEN** bleibt die Unterliste innerhalb desselben Punkts und die Reihenfolge der Inhalte bleibt erhalten

#### Scenario: Reiner Webverweis
- **WHEN** eine Stelle nur eine Website als zusätzliche Angabe hat
- **THEN** verlinkt ihre vollständige Bezeichnung direkt zum BUS-Ziel

### Requirement: Zugehörige Leistungen
Die Detailseite SHALL unabhängig vom Umfang der Beschreibung explizite BUS-Verweise mit Originaltitel als interne Links anzeigen. Ein alleiniger Rechtslink bleibt erhalten. Die Seite leitet nicht automatisch weiter.

#### Scenario: Mehrere Verweise
- **WHEN** der BUS eine Leistung mit Tätigkeiten, detaillierten Tätigkeiten oder verwandten Leistungen liefert
- **THEN** bleiben Gebiet und Sprache beim Aufruf erhalten und jede gültige fremde ID erscheint einmal

#### Scenario: Position und Navigation
- **WHEN** zugehörige Leistungen vorliegen
- **THEN** führt ein Sprunglink zur Liste nach den Fachinformationen und vor den Quellen
- **AND** ohne Einleitung und fachlichen Fließtext steht die Liste vor der zuständigen Stelle

#### Scenario: Keine Ziele
- **WHEN** keine nutzbaren Verweise vorliegen
- **THEN** entfällt der gesamte Abschnitt ohne Titelvergleich oder abgeleitete Ziele
