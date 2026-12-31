## ADDED Requirements

### Requirement: Titelbild passend ausliefern
Das Portal SHALL passende WebP-Varianten ausschließlich für das aktive Titelbild anbieten.

#### Scenario: Referenzbild
- **WHEN** ein WebP-fähiger Browser die Referenzstartseite öffnet
- **THEN** lädt er das Titelbild einmal mit weniger als 300000 Bytes und behält die bisherige Darstellung

#### Scenario: Paketwechsel
- **WHEN** das neue Paket kein Titelbild mehr enthält
- **THEN** liefern die vorherige PNG-Adresse und ihre WebP-Varianten 404

### Requirement: HTTP-Komprimierung
Die Node-Laufzeit SHALL die Übertragung öffentlicher HTML-Seiten und statischer CSS- und JavaScript-Dateien mit Gzip unterstützen.

#### Scenario: Gzip erlaubt
- **WHEN** der Browser Gzip bevorzugt
- **THEN** erhält er die komprimierte Antwort mit Vary für Accept-Encoding

#### Scenario: Gzip abgewählt
- **WHEN** der Browser Gzip mit Gewicht null ablehnt und identity erlaubt
- **THEN** erhält er unveränderte Bytes ohne Content-Encoding
