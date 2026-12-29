## ADDED Requirements

### Requirement: Gebietskatalog
Das Portal SHALL Ortsbezug und BUS-Zuordnungen erhalten.

#### Scenario: Lokaler Eintrag
- **WHEN** ein örtlicher Eintrag auf zwei Seiten vorkommt
- **THEN** erscheint er einmal und der Rückweg erhält Ort und Buchstaben

### Requirement: Auskunft
Das Portal SHALL örtliche Texte, Stellen und gelieferte Zugänge getrennt anzeigen.

#### Scenario: Keine Zuordnung
- **WHEN** keine Stelle zugeordnet ist
- **THEN** bleiben verfügbare Formulare und Dienste erreichbar und allgemeine Hilfe ist gekennzeichnet

#### Scenario: Störung
- **WHEN** eine Teilabfrage fehlschlägt
- **THEN** bleiben erfolgreiche Teile sichtbar und die Teilabfrage kann nach der Wartezeit wiederholt werden

### Requirement: Vollständige Ortswahl im Havelland
Das Portal SHALL die konfigurierten Städte und Gemeinden auf der Karte und alle Gebiete in der Liste zur Wahl stellen.

#### Scenario: Kartenauswahl
- **WHEN** eine Gemeindefläche oder ihr Listeneintrag gewählt wird
- **THEN** wechselt der Ortsbezug zur gleichen BUS-Gebiets-ID

#### Scenario: Ortsteil
- **WHEN** Ortsteile denselben Namen haben
- **THEN** zeigt die Liste die jeweilige Gemeinde und erhält die eigene BUS-ID des Ortsteils

### Requirement: Themen nach Gebiet
Das Portal SHALL beide Zielgruppen anhand der BUS-Hierarchie und des gewählten Gebietskatalogs erschließen.

#### Scenario: Gebietsfremde Zuordnung
- **WHEN** eine zugeordnete Leistung im gewählten Gebiet fehlt
- **THEN** bleibt sie im Themenzweig ausgeblendet

### Requirement: Behördenstandorte
Das Portal SHALL Verzeichniseinträge nach Standort von fachlichen Zuständigkeiten trennen.

#### Scenario: Fremde Stelle
- **WHEN** eine angeforderte Profil-ID im Standortverzeichnis fehlt
- **THEN** wird kein fremdes Profil geladen

### Requirement: Gebietsabgleich
Der Gebietsabgleich SHALL Änderungen vor der Übernahme erkennen.

#### Scenario: Abweichung im Prüfmodus
- **WHEN** die gültige Gebietsliste abweicht
- **THEN** meldet der Abgleich die Abweichung und lässt lokale Dateien unverändert

### Requirement: Vollständige und nachvollziehbare Verzeichnisse
Das Portal SHALL die Quelltitel erhalten und die Buchstabennavigation auch bei einleitenden Satzzeichen ermöglichen.

#### Scenario: Eingeklammerter Titelanfang
- **WHEN** ein Titel mit einem eingeklammerten Wort beginnt
- **THEN** ist der Eintrag unter dessen Anfangsbuchstaben mit unverändertem Titel sichtbar

#### Scenario: Wechselnde Gesamtzahl
- **WHEN** sich die gemeldete Gesamtzahl beim seitenweisen Laden ändert
- **THEN** kennzeichnet das Portal die Abfrage als fehlgeschlagen

#### Scenario: Leistung ohne Beschreibung
- **WHEN** der BUS nur einen Titel ohne Beschreibung liefert
- **THEN** bleibt der Titel sichtbar und die Seite erklärt die fehlende Beschreibung ohne eine technische Störung zu melden
