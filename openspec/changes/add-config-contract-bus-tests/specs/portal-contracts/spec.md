## ADDED Requirements

### Requirement: Gemeinsame Konfiguration
Das Portal SHALL für lokale Dateien und veröffentlichte Nutzdaten dieselben geschlossenen Felder und dieselbe Schemaversion voraussetzen.

#### Scenario: Lokaler Start
- **WHEN** eine gültige Datei ohne Studio-Zugang geprüft wird
- **THEN** ergibt sich dieselbe Konfiguration wie im Push

#### Scenario: Ungültige Fassung
- **WHEN** Portalbindung, Schema oder Versionsreihenfolge verletzt sind
- **THEN** bleibt die aktive Konfiguration erhalten

#### Scenario: Wiederholung
- **WHEN** derselbe Auftrag nach Verlust der Bestätigung erneut eintrifft
- **THEN** wird die aktive Version ohne erneuten Wechsel bestätigt

### Requirement: Kontrollierter HTTP-Test
Die Tests SHALL den serverseitigen Connector mit einem ausschließlich lokalen HTTP-Dienst und synthetischen Testdaten prüfen.

#### Scenario: Ausfall
- **WHEN** der Testdienst einen Fehler oder eine Abrufbegrenzung zurückgibt
- **THEN** zeigt der Browser eine Störung an und keinen leeren Trefferbestand
