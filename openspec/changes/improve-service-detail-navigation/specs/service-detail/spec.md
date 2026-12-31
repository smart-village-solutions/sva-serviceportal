## ADDED Requirements

### Requirement: Reihenfolge und Orientierung
Das Portal SHALL Anträge und Formulare vor dem örtlichen Kontakt zeigen und amtliche Einträge samt Verweisen erhalten.

#### Scenario: Lange Leistung
- **WHEN** eine Leistung Kosten, Unterlagen, lokale Hinweise und eine unbekannte Abschnittsart enthält
- **THEN** stehen Unterlagen vor Kosten und alle Angaben bleiben mit ihren zugehörigen Verweisen erreichbar

#### Scenario: Navigation
- **WHEN** ein Mensch auf einem schmalen Bildschirm einen Abschnitt auswählt
- **THEN** öffnet die kompakte Navigation den Abschnitt und übergibt den Fokus an das Ziel

#### Scenario: Erneuter Abruf
- **WHEN** ein fehlgeschlagener Formularabruf beim Wiederholen Formulare liefert
- **THEN** ist der Formularabschnitt auch im Inhaltsverzeichnis erreichbar

### Requirement: Ortswahl am Kontakt
Das Portal SHALL die bestehende Ortswahl im Ausgangsgebiet direkt an der Leistung anbieten, wenn die Ortsfunktion aktiv ist.

#### Scenario: Änderung und Abbruch
- **WHEN** die Ortswahl über den Kontakt geöffnet wird
- **THEN** führt Abbrechen zum Auslöser zurück und die Ortswahl erhält die Leistung mit dem neuen örtlichen Kontext

### Requirement: Antragsziele
Das Portal SHALL bei Online-Anträgen im Detail und in Listen den externen Wechsel mit einem Pfeil kennzeichnen und Ziel sowie neuen Tab für Screenreader ankündigen. Technische Statuszeilen entfallen.

#### Scenario: Externer Dienst
- **WHEN** der Antrag Parameter enthält
- **THEN** enthält die zugängliche Zielbeschreibung ausschließlich den Host als Adressangabe und lässt den Link unverändert

#### Scenario: Vorschau
- **WHEN** die Vorschau einen lokalen Beispielantrag liefert
- **THEN** kennzeichnet die zugängliche Linkbeschreibung den Beispielantrag

### Requirement: Kompakte Gebühren
Das Portal SHALL Kosten derselben Sprache gemeinsam darstellen, ohne die Zuordnung von Beträgen, Bedingungen und Links zu verändern.

#### Scenario: Allgemeine und örtliche Gebühren
- **WHEN** allgemeine und örtliche Kosten zusammen vorliegen
- **THEN** erscheinen sie unter einer gemeinsamen Überschrift mit einem Navigationsziel und der Ort bleibt beim örtlichen Betrag erkennbar

### Requirement: Drucken
Das Portal SHALL die Leistungsinformationen im Browser druckbar machen.

#### Scenario: Leistung mit Ortsbezug
- **WHEN** die Druckansicht aufgerufen wird
- **THEN** bleiben Gebiet, Texte, Kontakte und erlaubte Angebote lesbar und die interaktiven Werkzeuge entfallen
