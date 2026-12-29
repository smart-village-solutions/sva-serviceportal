## ADDED Requirements

### Requirement: Gemeinsame Navigation
Die Oberfläche SHALL den Ortsbezug und die Navigation auf allen Ansichten zugänglich halten.

#### Scenario: Orientierung auf kleinen Bildschirmen
- **WHEN** eine Person mit der Tastatur von der Startseite zur Hilfe wechselt
- **THEN** bleibt der Ort sichtbar und die Ansicht ist ohne horizontales Scrollen nutzbar

#### Scenario: Wechsel der Bedienungssprache
- **WHEN** die Sprache auf der Leistungsseite wechselt
- **THEN** bleiben Gebiet und Leistung erhalten und deutsche Quelleninhalte sind kenntlich

### Requirement: Eingabe und Systemzustände
Das Portal SHALL freie Eingaben im Anfragekörper übertragen und Treffer, Leerzustand, Warten und Ausfall unterscheiden.

#### Scenario: Störung
- **WHEN** die Anfrage fehlschlägt
- **THEN** bleibt eine erneute Suche möglich und eine Störung wird angekündigt

#### Scenario: Geteilte Leistung
- **WHEN** jemand aus der Ergebnisliste eine Leistung öffnet
- **THEN** enthält die Adresse keinen freien Suchtext

### Requirement: Fußzeile des Anbieters
Das Portal SHALL die konfigurierten Anbieterlinks des aktuellen Portals sowie das Software-Repository und die EUPL in der Fußzeile zugänglich machen.

#### Scenario: Fehlende Anbieterlinks
- **WHEN** für ein Portal keine Anbieterlinks eingerichtet sind
- **THEN** bleiben die internen Informationsseiten erreichbar und es erscheinen keine Links eines anderen Anbieters
