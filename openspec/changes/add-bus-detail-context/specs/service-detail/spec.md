## ADDED Requirements

### Requirement: Kontext der Leistung
Das Portal SHALL die Gebietsauswahl bei allen ergänzenden Abfragen erhalten und keine vermuteten Antragsparameter einsetzen.

#### Scenario: Antragslink
- **WHEN** der BUS einen fertig erzeugten Link für eine Leistung im gewählten Gebiet liefert
- **THEN** bleibt dessen vollständige Adresse erhalten und die Notfallsperre wirksam

#### Scenario: Lückenhafte Übersetzung
- **WHEN** englische Leistungsinformationen ohne lokale Ergänzungen verfügbar sind
- **THEN** bleiben deutsche örtliche Angaben mit ihrer Herkunft sichtbar

#### Scenario: Standort
- **WHEN** eine Adresse Zugangs-, Parkplatz- oder Verkehrsdaten enthält
- **THEN** erscheinen sie bei dieser Adresse und übergeordnete Stellen nur innerhalb des gewählten Verzeichnisses

#### Scenario: Vorschläge
- **WHEN** jemand einen Suchbegriff eingibt
- **THEN** stammen Vorschläge aus dem Gebiet und die reguläre Suche funktioniert auch bei Ausfall der Vorschläge

#### Scenario: Eingeschränkte Sichtbarkeit
- **WHEN** eine Person verborgen, anonymisiert oder nur für andere Anliegen oder Gebiete zuständig ist
- **THEN** erhält der Browser keine Angaben zu dieser Person
