## ADDED Requirements

### Requirement: Vollständiges Paket
Das Portal SHALL Medien, Domänen, Gebietsbeziehungen und redaktionelle Einstellungen als zusammengehörigen Stand prüfen.

#### Scenario: Fehlendes Medium
- **WHEN** ein Titelbild fehlt
- **THEN** bleibt der aktive Stand einschließlich der bisherigen Medien erhalten

#### Scenario: Ohne Gebietskarte
- **WHEN** keine Geometrie vorliegt
- **THEN** ist eine konfigurierte Ortswahl über die Liste möglich

### Requirement: Aktivierung
Der Betrieb SHALL lokale Pakete ohne Studio und Prozessneustart wechseln und zurücknehmen können.

#### Scenario: Erster Aufruf
- **WHEN** der Dateibetrieb noch keinen gültigen Stand hat
- **THEN** antwortet die Anwendung mit 503

#### Scenario: Rücknahme
- **WHEN** die vorherige Installation wiederhergestellt wird
- **THEN** erhält jedes geänderte Portal eine höhere Inhaltsversion

### Requirement: Isolation
Das Portal SHALL Inhalte, Medien, Karten, Statistikfreigaben, Zugänge und Sperren an das jeweilige Portal binden.

#### Scenario: Neue Belegung derselben Domain
- **WHEN** ein anderes Portal die Domain übernimmt
- **THEN** verschwinden die vorherigen Inhalte, Medien und Sitemap-Einträge aus der Auskunft

#### Scenario: Gesperrtes Ziel
- **WHEN** eine lokale Notfallsperre nach Neustart und Rücknahme weiter besteht
- **THEN** bleibt der Zugang deaktiviert und eine Kontaktalternative sichtbar

#### Scenario: Problem melden
- **WHEN** eine deutsch- oder englischsprachige Rückmeldung vorbereitet wird
- **THEN** enthält der Entwurf den aktuellen Ort und den bereinigten Link ohne Suchtext
