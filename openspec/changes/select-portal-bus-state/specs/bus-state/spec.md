## ADDED Requirements

### Requirement: Länderkennung pro Portal
Der Server SHALL für Live-Abfragen die konfigurierte Länderkennung an SVA-BUS senden und im Fehlerfall dieselbe Kennung protokollieren.

#### Scenario: Zwei Zugänge
- **WHEN** ein Portal ST verwendet und ein weiteres keine Kennung setzt
- **THEN** senden sie unabhängig voneinander ST und BB

#### Scenario: Ungültiger Wert
- **WHEN** eine unbekannte Kennung konfiguriert ist
- **THEN** scheitert die Live-Konfiguration vor der Abfrage
