## ADDED Requirements

### Requirement: Kontextgebundene Wiederverwendung
Das Portal SHALL geprüfte Ergebnisse bei aktivierter Speicherung nur im identischen Fachkontext wiederverwenden.

#### Scenario: Anfragen bündeln
- **WHEN** zwei identische Leistungsabrufe gleichzeitig eintreffen
- **THEN** läuft nur ein BUS-Abruf und beide erhalten unabhängige Kopien

#### Scenario: Kontextwechsel
- **WHEN** Gebiet, Sprache, Seite oder Portalversion wechselt
- **THEN** wird der vorherige Eintrag für diesen Kontext nicht verwendet

#### Scenario: Suche
- **WHEN** jemand eine freie Orts- oder Leistungssuche wiederholt
- **THEN** wird jede Anfrage ohne Speicherzugriff weitergeleitet

### Requirement: Begrenzte Aktualisierung
Der Server SHALL abgelaufene Einträge nur innerhalb konfigurierter Fristen nutzen und Aktualisierungsfehler zählen.

#### Scenario: Verzögerte Aktualisierung
- **WHEN** der erste Zugriff im Hintergrundfenster erfolgt
- **THEN** erhält er den bisherigen Stand und startet eine einzelne Aktualisierung

#### Scenario: Fehler
- **WHEN** die Hintergrundfrist vorbei ist und die Quelle gedrosselt wird
- **THEN** darf ein vorhandener Stand nur bis zum Ende der Fehlerfrist verwendet werden

#### Scenario: Zugang entzogen
- **WHEN** eine Aktualisierung mit 403 endet
- **THEN** wird der alte Stand verworfen
