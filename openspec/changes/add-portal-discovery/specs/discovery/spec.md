## ADDED Requirements

### Requirement: Serverseitige Auffindbarkeit
Das Portal SHALL vollständige Leistungsinhalte und passende Metadaten ohne JavaScript ausliefern.

#### Scenario: Mehrere Einstiege
- **WHEN** eine Leistung im gleichen Ort über Suche oder Verzeichnis aufgerufen wird
- **THEN** ist die bevorzugte Adresse identisch und frei von Suchbegriffen und Sitzungsreferenzen

#### Scenario: Unterschiedliche Zuständigkeiten
- **WHEN** zwei örtliche Auskünfte unterschiedliche Stellen enthalten
- **THEN** bleiben eigene örtliche Ziele erhalten

### Requirement: Steuerung der Indexierung
Das Portal SHALL Crawlerregeln, Sitemap und Sprachalternativen je Portal ausgeben.

#### Scenario: Vorschau und Suchzustand
- **WHEN** die Seite Beispieldaten, einen Fehler oder eine interne Suche zeigt
- **THEN** ist die Seite von der Indexierung ausgenommen
