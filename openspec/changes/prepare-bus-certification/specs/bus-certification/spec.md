## ADDED Requirements

### Requirement: Prüfbarkeit
Der Server SHALL fehlgeschlagene Abrufe ohne fachliche Nutzdaten diagnostizierbar machen.

#### Scenario: Fehlgeschlagene Suche
- **WHEN** der BUS eine Suche ablehnt
- **THEN** enthält das Betriebsprotokoll Zeitpunkt, Methode, abstrakten Pfad, Sprache, Dauer, Status und Fehlerklasse ohne Suchtext oder Schlüssel

### Requirement: Strukturierte Ortsdaten
Die Detailseite SHALL strukturierte Betrags- und Zeitbereiche zusätzlich zum Text anzeigen.

#### Scenario: Standortwechsel
- **WHEN** eine Leistung allgemeine und ortsgebundene Gebühren enthält
- **THEN** erscheinen die allgemeinen und die zum gewählten Gebiet passenden Angaben in der Gebietshierarchie
