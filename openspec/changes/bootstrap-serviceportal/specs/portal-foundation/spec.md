## ADDED Requirements

### Requirement: Lokaler Start
Das Portal SHALL ohne Netzwerkzugriff auf Fachdaten und ohne Schlüssel nach Leistungen suchen können.

#### Scenario: Lokale Recherche
- **WHEN** eine Person Wohngeld sucht
- **THEN** erscheint ein passender Treffer und ein Ortswechsel führt zur örtlichen Stelle

### Requirement: Geschützte Datenabfrage
Der Adapter SHALL nur die festgelegte SVA-API serverseitig ansprechen und die Antworten vor der Verwendung prüfen.

#### Scenario: Ungültige Antwort
- **WHEN** eine Abfrage fehlschlägt oder ein unerwartetes Format liefert
- **THEN** wird ein klassifizierter Fehler ohne Schlüssel oder Rohantwort zurückgegeben

#### Scenario: Leere Liste
- **WHEN** die gültige Antwort keine Treffer enthält
- **THEN** bleibt das Ergebnis von einem technischen Fehler unterscheidbar
