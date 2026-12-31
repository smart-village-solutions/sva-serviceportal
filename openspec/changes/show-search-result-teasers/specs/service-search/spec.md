## ADDED Requirements

### Requirement: Kurztext aus der Freitextantwort
Das Portal SHALL passende Kurztexte innerhalb der Trefferzeile ohne zusätzliche BUS-Anfrage für die Beschreibung anzeigen.

#### Scenario: Vollständiger Teaser und gekürzter Auszug
- **WHEN** ein Treffer einen lesbaren, vom Titel abweichenden Textblock mit dem Schlüssel `TEASER` enthält
- **THEN** hat dieser Vorrang vor dem Feld `teaser`. Bei fehlendem oder ungeeignetem Block wird das Feld geprüft.

#### Scenario: HTML in einem Treffer
- **WHEN** eine Leistung einen formatierten Teaser hat
- **THEN** erscheint unter dem Titel der lesbare Text mit höchstens 210 Zeichen ohne eingebettete Links oder aktive Inhalte

#### Scenario: Fehlende oder ungeeignete Angabe
- **WHEN** weder Textblock noch Feld nach Bereinigung einen lesbaren, vom Titel abweichenden Text liefern
- **THEN** bleibt der ursprüngliche Treffer ohne leere Zusatzzeile an seiner Position

#### Scenario: Sprachwahl und Ortswechsel
- **WHEN** die Suche mit einem anderen Ort oder einer anderen Sprache erneut ausgeführt wird
- **THEN** enthält die Zeile nur die Beschreibung der aktuellen Antwort und der Link behält den Leistungstitel als zugänglichen Namen

### Requirement: Vorschlagsliste am Suchfeld
Das Portal SHALL passende BUS-Titel ab drei Zeichen in einer Liste in Eingabebreite anbieten. Die Textposition bleibt beim Überfahren mit dem Mauszeiger unverändert.

#### Scenario: Mehrere Vorschläge
- **WHEN** mehrere Titel aus der Gebietsauswahl mit dem eingegebenen Text beginnen
- **THEN** stehen bis zu sechs Titel zur Wahl und die Eingabe bleibt bis zur Auswahl unverändert

#### Scenario: Tastatur und freie Suche
- **WHEN** die Vorschlagsliste geöffnet ist
- **THEN** markieren die Pfeiltasten einen Titel, Enter übernimmt die Markierung und Escape schließt die Liste. Ohne Markierung startet Enter die eingegebene Suche.
