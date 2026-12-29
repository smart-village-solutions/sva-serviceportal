## ADDED Requirements

### Requirement: Lesender Datenvergleich
Der Prüflauf SHALL ausschließlich den SVA-BUS-Adapter verwenden und den Referenzstand unverändert lassen.

#### Scenario: Geänderte Stelle
- **WHEN** eine andere Stelle gemeldet wird
- **THEN** erhält der betroffene Fall den Hinweis auf eine fachliche Abweichung

#### Scenario: Störung
- **WHEN** eine API-Antwort technisch nicht auswertbar ist
- **THEN** bleibt der Fall ungeprüft und der Lauf meldet die Störungsart

### Requirement: Suchkontext
Das Portal SHALL teilbare Adressen ohne freie Eingabe erzeugen.

#### Scenario: Neue Sitzung
- **WHEN** ein Leistungslink aus einer Suche in einer neuen Sitzung geöffnet wird
- **THEN** bleiben Gebiet und Leistung erhalten und der Suchbegriff verbleibt in der ursprünglichen Sitzung
