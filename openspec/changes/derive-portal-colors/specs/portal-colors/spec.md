## ADDED Requirements

### Requirement: Kommunale Farben
Die Darstellung SHALL Flächen, Rahmen und Karten aus der aktiven Portalpalette ableiten und weiße Schrift auf Aktionen mit mindestens 4,5 zu 1 Kontrast darstellen.

#### Scenario: Eigenständige Aktionsfarbe
- **WHEN** eine zulässige Aktionsfarbe gesetzt ist
- **THEN** verwenden Suchbereich und primäre Schaltflächen diese Farbe und Überschriften behalten die Primärfarbe

#### Scenario: Bestandsportal
- **WHEN** die Aktionsfarbe fehlt
- **THEN** dient die Primärfarbe als Aktionsfarbe

#### Scenario: Zu helle Aktionsfarbe
- **WHEN** der Kontrast gegenüber Weiß unzureichend ist
- **THEN** wird das Paket vor der Aktivierung abgewiesen
